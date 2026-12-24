"""Deny-by-default multi-tenant AuthorizationService & RBAC lifecycle logic."""

import hashlib
import secrets
import uuid
from datetime import UTC, datetime, timedelta

from sqlalchemy import delete, func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import AppAPIError
from app.core.rbac import ALL_PERMISSION_CODES
from app.models.membership_role import MembershipRole
from app.models.organization import Organization, OrganizationStatus
from app.models.organization_invitation import InvitationStatus, OrganizationInvitation
from app.models.organization_membership import MembershipStatus, OrganizationMembership
from app.models.permission import Permission
from app.models.platform_admin import (
    PlatformAdmin,
    PlatformAdminRole,
    PlatformPermission,
    PlatformRolePermission,
)
from app.models.role import Role
from app.models.role_permission import RolePermission
from app.models.user import User, UserStatus
from app.schemas.invitation import InvitationCreateRequest
from app.schemas.membership import MembershipUpdateRequest
from app.schemas.role import RoleCreateRequest, RoleUpdateRequest
from app.schemas.user import UserCreateRequest, UserProfileUpdateRequest


def _utc_now() -> datetime:
    return datetime.now(UTC)


def _normalize_email(email: str) -> str:
    return email.strip().lower()


def _hash_token(raw_token: str) -> str:
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


class AuthorizationService:
    """Evaluates effective permissions strictly from active DB memberships & active roles."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def get_active_user(self, user_id: uuid.UUID) -> User:
        user = (
            await self._session.execute(
                select(User).where(User.id == user_id, User.deleted_at.is_(None))
            )
        ).scalar_one_or_none()
        if user is None:
            raise AppAPIError(status_code=401, code="USER_NOT_FOUND", message="User not found.")
        if user.status != UserStatus.ACTIVE.value:
            raise AppAPIError(
                status_code=403,
                code="USER_RESTRICTED",
                message=f"User account is {user.status} and cannot access resources.",
            )
        return user

    async def get_user_memberships(self, user_id: uuid.UUID) -> list[OrganizationMembership]:
        rows = (
            await self._session.execute(
                select(OrganizationMembership).where(
                    OrganizationMembership.user_id == user_id,
                    OrganizationMembership.membership_status != MembershipStatus.REMOVED.value,
                )
            )
        ).scalars()
        return list(rows)

    async def get_active_membership(
        self,
        *,
        user_id: uuid.UUID,
        organization_id: uuid.UUID,
    ) -> OrganizationMembership:
        await self.get_active_user(user_id)
        org = (
            await self._session.execute(
                select(Organization).where(
                    Organization.id == organization_id,
                    Organization.deleted_at.is_(None),
                )
            )
        ).scalar_one_or_none()
        if org is None:
            raise AppAPIError(
                status_code=404,
                code="ORGANIZATION_NOT_FOUND",
                message="Organization not found.",
            )
        if org.status != OrganizationStatus.ACTIVE.value:
            raise AppAPIError(
                status_code=403,
                code="ORGANIZATION_RESTRICTED",
                message=f"Organization is {org.status}.",
            )
        membership = (
            await self._session.execute(
                select(OrganizationMembership).where(
                    OrganizationMembership.organization_id == organization_id,
                    OrganizationMembership.user_id == user_id,
                    OrganizationMembership.membership_status == MembershipStatus.ACTIVE.value,
                )
            )
        ).scalar_one_or_none()
        if membership is None:
            raise AppAPIError(
                status_code=403,
                code="TENANT_ACCESS_DENIED",
                message="No active membership for this organization.",
            )
        return membership

    async def get_membership_roles(
        self,
        *,
        organization_id: uuid.UUID,
        membership_id: uuid.UUID,
    ) -> list[Role]:
        rows = (
            await self._session.execute(
                select(Role)
                .join(MembershipRole, MembershipRole.role_id == Role.id)
                .where(
                    MembershipRole.organization_id == organization_id,
                    MembershipRole.membership_id == membership_id,
                    Role.organization_id == organization_id,
                    Role.is_active.is_(True),
                )
            )
        ).scalars()
        return list(rows)

    async def get_effective_permissions(
        self,
        *,
        user_id: uuid.UUID,
        organization_id: uuid.UUID,
    ) -> tuple[OrganizationMembership, list[str], set[str]]:
        membership = await self.get_active_membership(
            user_id=user_id,
            organization_id=organization_id,
        )
        roles = await self.get_membership_roles(
            organization_id=organization_id,
            membership_id=membership.id,
        )
        if not roles:
            return membership, [], set()
        role_ids = [r.id for r in roles]
        perm_codes = set(
            (
                await self._session.execute(
                    select(Permission.code)
                    .join(RolePermission, RolePermission.permission_id == Permission.id)
                    .where(RolePermission.role_id.in_(role_ids))
                )
            )
            .scalars()
            .all()
        )
        return membership, [r.slug for r in roles], perm_codes

    async def has_permission(
        self,
        *,
        user_id: uuid.UUID,
        organization_id: uuid.UUID,
        permission_code: str,
    ) -> bool:
        try:
            _, _, perms = await self.get_effective_permissions(
                user_id=user_id,
                organization_id=organization_id,
            )
            return permission_code in perms
        except AppAPIError:
            return False

    async def require_permission(
        self,
        *,
        user_id: uuid.UUID,
        organization_id: uuid.UUID,
        permission_code: str,
    ) -> OrganizationMembership:
        membership, _, perms = await self.get_effective_permissions(
            user_id=user_id,
            organization_id=organization_id,
        )
        if permission_code not in perms:
            raise AppAPIError(
                status_code=403,
                code="PERMISSION_DENIED",
                message=f"Missing required permission '{permission_code}'.",
            )
        return membership

    async def validate_platform_permission(
        self,
        *,
        user_id: uuid.UUID,
        platform_permission_code: str,
    ) -> bool:
        """Strictly separate platform admin permissions from organization roles."""
        stmt = (
            select(func.count(PlatformPermission.id))
            .join(
                PlatformRolePermission,
                PlatformRolePermission.platform_permission_id == PlatformPermission.id,
            )
            .join(
                PlatformAdminRole,
                PlatformAdminRole.platform_role_id == PlatformRolePermission.platform_role_id,
            )
            .join(PlatformAdmin, PlatformAdmin.id == PlatformAdminRole.platform_admin_id)
            .where(
                PlatformAdmin.user_id == user_id,
                PlatformAdmin.is_active.is_(True),
                PlatformPermission.code == platform_permission_code,
            )
        )
        count = int((await self._session.execute(stmt)).scalar_one() or 0)
        return count > 0

    async def count_active_owners(self, organization_id: uuid.UUID) -> int:
        stmt = (
            select(func.count(OrganizationMembership.id))
            .join(
                MembershipRole,
                MembershipRole.membership_id == OrganizationMembership.id,
            )
            .join(Role, Role.id == MembershipRole.role_id)
            .where(
                OrganizationMembership.organization_id == organization_id,
                OrganizationMembership.membership_status == MembershipStatus.ACTIVE.value,
                Role.organization_id == organization_id,
                Role.slug == "organization-owner",
                Role.is_active.is_(True),
            )
        )
        return int((await self._session.execute(stmt)).scalar_one() or 0)

    # --- User, Member, Role, and Invitation Operations ---

    async def create_user(self, payload: UserCreateRequest) -> User:
        norm = _normalize_email(str(payload.email))
        exists = (
            await self._session.execute(select(User.id).where(User.normalized_email == norm))
        ).scalar_one_or_none()
        if exists is not None:
            raise AppAPIError(
                status_code=409,
                code="DUPLICATE_EMAIL",
                message="A user with this email already exists.",
            )
        display = payload.display_name or (
            f"{payload.first_name} {payload.last_name}".strip()
            if payload.last_name
            else payload.first_name
        )
        user = User(
            first_name=payload.first_name.strip(),
            last_name=payload.last_name.strip() if payload.last_name else None,
            display_name=display,
            email=str(payload.email),
            normalized_email=norm,
            phone_number=payload.phone_number,
            preferred_language=payload.preferred_language,
            timezone=payload.timezone,
            status=UserStatus.ACTIVE.value,
        )
        self._session.add(user)
        try:
            await self._session.commit()
            await self._session.refresh(user)
            return user
        except IntegrityError as exc:
            await self._session.rollback()
            raise AppAPIError(
                status_code=409,
                code="DUPLICATE_EMAIL",
                message="A user with this email already exists.",
            ) from exc

    async def update_user_profile(
        self,
        user_id: uuid.UUID,
        payload: UserProfileUpdateRequest,
    ) -> User:
        user = await self.get_active_user(user_id)
        for key, value in payload.model_dump(exclude_unset=True).items():
            setattr(user, key, value)
        user.updated_at = _utc_now()
        await self._session.commit()
        await self._session.refresh(user)
        return user

    async def add_member(
        self,
        *,
        organization_id: uuid.UUID,
        user_id: uuid.UUID,
        role_id: uuid.UUID | None = None,
        invited_by: uuid.UUID | None = None,
    ) -> OrganizationMembership:
        existing = (
            await self._session.execute(
                select(OrganizationMembership).where(
                    OrganizationMembership.organization_id == organization_id,
                    OrganizationMembership.user_id == user_id,
                )
            )
        ).scalar_one_or_none()
        if existing is not None:
            raise AppAPIError(
                status_code=409,
                code="DUPLICATE_MEMBERSHIP",
                message="User already has a membership record in this organization.",
            )
        mem = OrganizationMembership(
            organization_id=organization_id,
            user_id=user_id,
            membership_status=MembershipStatus.ACTIVE.value,
            invited_by=invited_by,
            joined_at=_utc_now(),
        )
        self._session.add(mem)
        await self._session.flush()
        if role_id is not None:
            await self._assign_role_internal(
                organization_id=organization_id,
                membership=mem,
                role_id=role_id,
                assigned_by=invited_by,
            )
        await self._session.commit()
        await self._session.refresh(mem)
        return mem

    async def _assign_role_internal(
        self,
        *,
        organization_id: uuid.UUID,
        membership: OrganizationMembership,
        role_id: uuid.UUID,
        assigned_by: uuid.UUID | None,
    ) -> None:
        role = (
            await self._session.execute(
                select(Role).where(
                    Role.id == role_id,
                    Role.organization_id == organization_id,
                )
            )
        ).scalar_one_or_none()
        if role is None:
            raise AppAPIError(
                status_code=404,
                code="ROLE_NOT_FOUND",
                message="Role not found in this organization.",
            )
        exists = (
            await self._session.execute(
                select(MembershipRole).where(
                    MembershipRole.membership_id == membership.id,
                    MembershipRole.role_id == role.id,
                )
            )
        ).scalar_one_or_none()
        if exists is None:
            self._session.add(
                MembershipRole(
                    organization_id=organization_id,
                    membership_id=membership.id,
                    role_id=role.id,
                    assigned_by=assigned_by,
                )
            )
            await self._session.flush()

    async def assign_role(
        self,
        *,
        organization_id: uuid.UUID,
        member_id: uuid.UUID,
        role_id: uuid.UUID,
        actor_user_id: uuid.UUID,
    ) -> None:
        await self.require_permission(
            user_id=actor_user_id,
            organization_id=organization_id,
            permission_code="members.roles.assign",
        )
        membership = (
            await self._session.execute(
                select(OrganizationMembership).where(
                    OrganizationMembership.id == member_id,
                    OrganizationMembership.organization_id == organization_id,
                    OrganizationMembership.membership_status != MembershipStatus.REMOVED.value,
                )
            )
        ).scalar_one_or_none()
        if membership is None:
            raise AppAPIError(
                status_code=404,
                code="MEMBER_NOT_FOUND",
                message="Organization member not found.",
            )
        role = (
            await self._session.execute(
                select(Role).where(
                    Role.id == role_id,
                    Role.organization_id == organization_id,
                )
            )
        ).scalar_one_or_none()
        if role is None:
            raise AppAPIError(
                status_code=404,
                code="ROLE_NOT_FOUND",
                message="Role not found in this organization.",
            )
        if role.slug == "organization-owner":
            _, actor_roles, _ = await self.get_effective_permissions(
                user_id=actor_user_id,
                organization_id=organization_id,
            )
            if "organization-owner" not in actor_roles:
                raise AppAPIError(
                    status_code=403,
                    code="PRIVILEGE_ESCALATION_BLOCKED",
                    message="Only an Organization Owner may assign the Organization Owner role.",
                )
        await self._assign_role_internal(
            organization_id=organization_id,
            membership=membership,
            role_id=role_id,
            assigned_by=actor_user_id,
        )
        await self._session.commit()

    async def remove_member(
        self,
        *,
        organization_id: uuid.UUID,
        member_id: uuid.UUID,
        actor_user_id: uuid.UUID,
    ) -> None:
        await self.require_permission(
            user_id=actor_user_id,
            organization_id=organization_id,
            permission_code="members.remove",
        )
        membership = (
            await self._session.execute(
                select(OrganizationMembership).where(
                    OrganizationMembership.id == member_id,
                    OrganizationMembership.organization_id == organization_id,
                    OrganizationMembership.membership_status != MembershipStatus.REMOVED.value,
                )
            )
        ).scalar_one_or_none()
        if membership is None:
            raise AppAPIError(
                status_code=404,
                code="MEMBER_NOT_FOUND",
                message="Organization member not found.",
            )
        target_roles = await self.get_membership_roles(
            organization_id=organization_id,
            membership_id=membership.id,
        )
        if any(r.slug == "organization-owner" for r in target_roles):
            owners = await self.count_active_owners(organization_id)
            if owners <= 1:
                raise AppAPIError(
                    status_code=409,
                    code="LAST_OWNER_PROTECTED",
                    message="Cannot remove the final active Organization Owner.",
                )
        now = _utc_now()
        membership.membership_status = MembershipStatus.REMOVED.value
        membership.removed_at = now
        membership.updated_at = now
        await self._session.commit()

    async def remove_role_from_member(
        self,
        *,
        organization_id: uuid.UUID,
        member_id: uuid.UUID,
        role_id: uuid.UUID,
        actor_user_id: uuid.UUID,
    ) -> None:
        await self.require_permission(
            user_id=actor_user_id,
            organization_id=organization_id,
            permission_code="members.roles.assign",
        )
        role = (
            await self._session.execute(
                select(Role).where(Role.id == role_id, Role.organization_id == organization_id)
            )
        ).scalar_one_or_none()
        if role is None:
            raise AppAPIError(status_code=404, code="ROLE_NOT_FOUND", message="Role not found.")
        if role.slug == "organization-owner":
            owners = await self.count_active_owners(organization_id)
            if owners <= 1:
                raise AppAPIError(
                    status_code=409,
                    code="LAST_OWNER_PROTECTED",
                    message="Cannot remove owner role from the final active Organization Owner.",
                )
        await self._session.execute(
            delete(MembershipRole).where(
                MembershipRole.organization_id == organization_id,
                MembershipRole.membership_id == member_id,
                MembershipRole.role_id == role_id,
            )
        )
        await self._session.commit()

    async def update_member(
        self,
        *,
        organization_id: uuid.UUID,
        member_id: uuid.UUID,
        payload: MembershipUpdateRequest,
        actor_user_id: uuid.UUID,
    ) -> OrganizationMembership:
        await self.require_permission(
            user_id=actor_user_id,
            organization_id=organization_id,
            permission_code="members.update",
        )
        mem = (
            await self._session.execute(
                select(OrganizationMembership).where(
                    OrganizationMembership.id == member_id,
                    OrganizationMembership.organization_id == organization_id,
                )
            )
        ).scalar_one_or_none()
        if mem is None:
            raise AppAPIError(status_code=404, code="MEMBER_NOT_FOUND", message="Member not found.")
        updates = payload.model_dump(exclude_unset=True)
        if "membership_status" in updates and updates["membership_status"] is not None:
            new_st = updates["membership_status"].value
            if new_st in {MembershipStatus.SUSPENDED.value, MembershipStatus.REMOVED.value}:
                target_roles = await self.get_membership_roles(
                    organization_id=organization_id, membership_id=mem.id
                )
                if (
                    any(r.slug == "organization-owner" for r in target_roles)
                    and await self.count_active_owners(organization_id) <= 1
                ):
                    raise AppAPIError(
                        status_code=409,
                        code="LAST_OWNER_PROTECTED",
                        message="Cannot suspend or remove the final active Organization Owner.",
                    )
            updates["membership_status"] = new_st
        for key, value in updates.items():
            setattr(mem, key, value)
        mem.updated_at = _utc_now()
        await self._session.commit()
        await self._session.refresh(mem)
        return mem

    async def create_custom_role(
        self,
        *,
        organization_id: uuid.UUID,
        payload: RoleCreateRequest,
        actor_user_id: uuid.UUID,
    ) -> tuple[Role, list[str]]:
        await self.require_permission(
            user_id=actor_user_id,
            organization_id=organization_id,
            permission_code="roles.create",
        )
        invalid_codes = [c for c in payload.permission_codes if c not in ALL_PERMISSION_CODES]
        if invalid_codes:
            raise AppAPIError(
                status_code=422,
                code="INVALID_PERMISSION",
                message=f"Unknown permission codes: {', '.join(invalid_codes)}",
            )
        existing = (
            await self._session.execute(
                select(Role.id).where(
                    Role.organization_id == organization_id,
                    Role.slug == payload.slug,
                )
            )
        ).scalar_one_or_none()
        if existing is not None:
            raise AppAPIError(
                status_code=409,
                code="DUPLICATE_ROLE",
                message=f"Role slug '{payload.slug}' already exists in this organization.",
            )
        role = Role(
            organization_id=organization_id,
            name=payload.name.strip(),
            slug=payload.slug,
            description=payload.description,
            is_system_role=False,
            is_active=True,
        )
        self._session.add(role)
        await self._session.flush()
        perms = (
            await self._session.execute(
                select(Permission).where(Permission.code.in_(payload.permission_codes))
            )
        ).scalars()
        for perm in perms:
            self._session.add(RolePermission(role_id=role.id, permission_id=perm.id))
        await self._session.commit()
        await self._session.refresh(role)
        return role, sorted(set(payload.permission_codes))

    async def update_role(
        self,
        *,
        organization_id: uuid.UUID,
        role_id: uuid.UUID,
        payload: RoleUpdateRequest,
        actor_user_id: uuid.UUID,
    ) -> Role:
        await self.require_permission(
            user_id=actor_user_id,
            organization_id=organization_id,
            permission_code="roles.update",
        )
        role = (
            await self._session.execute(
                select(Role).where(Role.id == role_id, Role.organization_id == organization_id)
            )
        ).scalar_one_or_none()
        if role is None:
            raise AppAPIError(status_code=404, code="ROLE_NOT_FOUND", message="Role not found.")
        if role.is_system_role:
            raise AppAPIError(
                status_code=403,
                code="SYSTEM_ROLE_PROTECTED",
                message="Protected system roles cannot be modified.",
            )
        for key, value in payload.model_dump(exclude_unset=True).items():
            if key == "permission_codes" and value is not None:
                invalid = [c for c in value if c not in ALL_PERMISSION_CODES]
                if invalid:
                    raise AppAPIError(
                        status_code=422,
                        code="INVALID_PERMISSION",
                        message=f"Unknown permission codes: {', '.join(invalid)}",
                    )
                await self._session.execute(
                    delete(RolePermission).where(RolePermission.role_id == role.id)
                )
                perms = (
                    await self._session.execute(
                        select(Permission).where(Permission.code.in_(value))
                    )
                ).scalars()
                for perm in perms:
                    self._session.add(RolePermission(role_id=role.id, permission_id=perm.id))
            else:
                setattr(role, key, value)
        role.updated_at = _utc_now()
        await self._session.commit()
        await self._session.refresh(role)
        return role

    async def delete_role(
        self,
        *,
        organization_id: uuid.UUID,
        role_id: uuid.UUID,
        actor_user_id: uuid.UUID,
    ) -> None:
        await self.require_permission(
            user_id=actor_user_id,
            organization_id=organization_id,
            permission_code="roles.delete",
        )
        role = (
            await self._session.execute(
                select(Role).where(Role.id == role_id, Role.organization_id == organization_id)
            )
        ).scalar_one_or_none()
        if role is None:
            raise AppAPIError(status_code=404, code="ROLE_NOT_FOUND", message="Role not found.")
        if role.is_system_role:
            raise AppAPIError(
                status_code=403,
                code="SYSTEM_ROLE_PROTECTED",
                message="Protected system roles cannot be deleted.",
            )
        await self._session.delete(role)
        await self._session.commit()

    async def create_invitation(
        self,
        *,
        organization_id: uuid.UUID,
        payload: InvitationCreateRequest,
        actor_user_id: uuid.UUID,
    ) -> OrganizationInvitation:
        await self.require_permission(
            user_id=actor_user_id,
            organization_id=organization_id,
            permission_code="members.invite",
        )
        norm_email = _normalize_email(str(payload.invited_email))
        dup = (
            await self._session.execute(
                select(OrganizationInvitation.id).where(
                    OrganizationInvitation.organization_id == organization_id,
                    OrganizationInvitation.invited_email == norm_email,
                    OrganizationInvitation.invitation_status == InvitationStatus.PENDING.value,
                )
            )
        ).scalar_one_or_none()
        if dup is not None:
            raise AppAPIError(
                status_code=409,
                code="DUPLICATE_INVITATION",
                message="A pending invitation already exists for this email.",
            )
        if payload.role_id is not None:
            role = (
                await self._session.execute(
                    select(Role).where(
                        Role.id == payload.role_id,
                        Role.organization_id == organization_id,
                    )
                )
            ).scalar_one_or_none()
            if role is None:
                raise AppAPIError(
                    status_code=404,
                    code="ROLE_NOT_FOUND",
                    message="Invited role not found in this organization.",
                )
        raw_token = secrets.token_urlsafe(32)
        inv = OrganizationInvitation(
            organization_id=organization_id,
            invited_email=norm_email,
            role_id=payload.role_id,
            invited_by=actor_user_id,
            invitation_status=InvitationStatus.PENDING.value,
            token_hash=_hash_token(raw_token),
            expires_at=_utc_now() + timedelta(hours=payload.expires_in_hours),
        )
        self._session.add(inv)
        await self._session.commit()
        await self._session.refresh(inv)
        return inv

    async def revoke_invitation(
        self,
        *,
        organization_id: uuid.UUID,
        invitation_id: uuid.UUID,
        actor_user_id: uuid.UUID,
    ) -> None:
        await self.require_permission(
            user_id=actor_user_id,
            organization_id=organization_id,
            permission_code="members.invite",
        )
        inv = (
            await self._session.execute(
                select(OrganizationInvitation).where(
                    OrganizationInvitation.id == invitation_id,
                    OrganizationInvitation.organization_id == organization_id,
                )
            )
        ).scalar_one_or_none()
        if inv is None:
            raise AppAPIError(
                status_code=404,
                code="INVITATION_NOT_FOUND",
                message="Invitation not found.",
            )
        inv.invitation_status = InvitationStatus.REVOKED.value
        inv.revoked_at = _utc_now()
        inv.updated_at = _utc_now()
        await self._session.commit()
