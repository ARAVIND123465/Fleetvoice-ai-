"""Protected RBAC API endpoints: users, members, roles, permissions & invitations."""

import uuid

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import AppAPIError
from app.core.tenancy import AuthenticatedPrincipal
from app.db.async_session import get_async_db
from app.dependencies.organization import get_current_principal
from app.models.membership_role import MembershipRole
from app.models.organization_invitation import OrganizationInvitation
from app.models.organization_membership import MembershipStatus, OrganizationMembership
from app.models.permission import Permission
from app.models.role import Role
from app.models.role_permission import RolePermission
from app.schemas.invitation import InvitationCreateRequest, InvitationResponse
from app.schemas.membership import (
    AssignRoleRequest,
    MembershipListResponse,
    MembershipResponse,
    MembershipUpdateRequest,
)
from app.schemas.permission import EffectivePermissionsResponse, PermissionResponse
from app.schemas.role import RoleCreateRequest, RoleResponse, RoleUpdateRequest
from app.schemas.user import UserProfileUpdateRequest, UserResponse
from app.services.authorization_service import AuthorizationService

router = APIRouter(tags=["Users, Roles & Permissions"])


def _auth_svc(session: AsyncSession = Depends(get_async_db)) -> AuthorizationService:  # noqa: B008
    return AuthorizationService(session)


@router.get("/users/me", response_model=UserResponse)
async def get_me(
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    svc: AuthorizationService = Depends(_auth_svc),  # noqa: B008
) -> UserResponse:
    return UserResponse.model_validate(await svc.get_active_user(principal.user_id))


@router.patch("/users/me", response_model=UserResponse)
async def patch_me(
    payload: UserProfileUpdateRequest,
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    svc: AuthorizationService = Depends(_auth_svc),  # noqa: B008
) -> UserResponse:
    return UserResponse.model_validate(await svc.update_user_profile(principal.user_id, payload))


@router.get("/users/me/organizations")
async def get_my_organizations(
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    svc: AuthorizationService = Depends(_auth_svc),  # noqa: B008
) -> list[dict[str, str]]:
    memberships = await svc.get_user_memberships(principal.user_id)
    return [
        {
            "organization_id": str(m.organization_id),
            "membership_id": str(m.id),
            "membership_status": m.membership_status,
        }
        for m in memberships
    ]


@router.get("/permissions", response_model=list[PermissionResponse])
async def list_permissions(
    module: str | None = Query(default=None),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> list[PermissionResponse]:
    _ = principal
    stmt = select(Permission)
    if module:
        stmt = stmt.where(Permission.module == module)
    rows = (await session.execute(stmt.order_by(Permission.code))).scalars().all()
    return [PermissionResponse.model_validate(r) for r in rows]


@router.get(
    "/organizations/{organization_id}/me/permissions",
    response_model=EffectivePermissionsResponse,
)
async def get_my_effective_permissions(
    organization_id: uuid.UUID,
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    svc: AuthorizationService = Depends(_auth_svc),  # noqa: B008
) -> EffectivePermissionsResponse:
    mem, slugs, perms = await svc.get_effective_permissions(
        user_id=principal.user_id,
        organization_id=organization_id,
    )
    return EffectivePermissionsResponse(
        organization_id=organization_id,
        user_id=principal.user_id,
        membership_id=mem.id,
        role_slugs=sorted(slugs),
        permissions=sorted(perms),
    )


@router.get(
    "/organizations/{organization_id}/members",
    response_model=MembershipListResponse,
)
async def list_members(
    organization_id: uuid.UUID,
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    svc: AuthorizationService = Depends(_auth_svc),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> MembershipListResponse:
    await svc.require_permission(
        user_id=principal.user_id,
        organization_id=organization_id,
        permission_code="members.read",
    )
    rows = (
        (
            await session.execute(
                select(OrganizationMembership)
                .where(
                    OrganizationMembership.organization_id == organization_id,
                    OrganizationMembership.membership_status != MembershipStatus.REMOVED.value,
                )
                .limit(limit)
                .offset(offset)
            )
        )
        .scalars()
        .all()
    )
    items: list[MembershipResponse] = []
    for row in rows:
        role_ids = list(
            (
                await session.execute(
                    select(MembershipRole.role_id).where(MembershipRole.membership_id == row.id)
                )
            )
            .scalars()
            .all()
        )
        resp = MembershipResponse.model_validate(row)
        resp.role_ids = role_ids
        items.append(resp)
    return MembershipListResponse(items=items, total=len(items), limit=limit, offset=offset)


@router.get(
    "/organizations/{organization_id}/members/{member_id}",
    response_model=MembershipResponse,
)
async def get_member(
    organization_id: uuid.UUID,
    member_id: uuid.UUID,
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    svc: AuthorizationService = Depends(_auth_svc),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> MembershipResponse:
    await svc.require_permission(
        user_id=principal.user_id,
        organization_id=organization_id,
        permission_code="members.read",
    )
    row = (
        await session.execute(
            select(OrganizationMembership).where(
                OrganizationMembership.id == member_id,
                OrganizationMembership.organization_id == organization_id,
            )
        )
    ).scalar_one_or_none()
    if row is None:
        raise AppAPIError(status_code=404, code="MEMBER_NOT_FOUND", message="Member not found.")
    return MembershipResponse.model_validate(row)


@router.patch(
    "/organizations/{organization_id}/members/{member_id}",
    response_model=MembershipResponse,
)
async def patch_member(
    organization_id: uuid.UUID,
    member_id: uuid.UUID,
    payload: MembershipUpdateRequest,
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    svc: AuthorizationService = Depends(_auth_svc),  # noqa: B008
) -> MembershipResponse:
    updated = await svc.update_member(
        organization_id=organization_id,
        member_id=member_id,
        payload=payload,
        actor_user_id=principal.user_id,
    )
    return MembershipResponse.model_validate(updated)


@router.delete(
    "/organizations/{organization_id}/members/{member_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_member(
    organization_id: uuid.UUID,
    member_id: uuid.UUID,
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    svc: AuthorizationService = Depends(_auth_svc),  # noqa: B008
) -> Response:
    await svc.remove_member(
        organization_id=organization_id,
        member_id=member_id,
        actor_user_id=principal.user_id,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post(
    "/organizations/{organization_id}/members/{member_id}/roles",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def post_member_role(
    organization_id: uuid.UUID,
    member_id: uuid.UUID,
    payload: AssignRoleRequest,
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    svc: AuthorizationService = Depends(_auth_svc),  # noqa: B008
) -> Response:
    await svc.assign_role(
        organization_id=organization_id,
        member_id=member_id,
        role_id=payload.role_id,
        actor_user_id=principal.user_id,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.delete(
    "/organizations/{organization_id}/members/{member_id}/roles/{role_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_member_role(
    organization_id: uuid.UUID,
    member_id: uuid.UUID,
    role_id: uuid.UUID,
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    svc: AuthorizationService = Depends(_auth_svc),  # noqa: B008
) -> Response:
    await svc.remove_role_from_member(
        organization_id=organization_id,
        member_id=member_id,
        role_id=role_id,
        actor_user_id=principal.user_id,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/organizations/{organization_id}/roles", response_model=list[RoleResponse])
async def list_roles(
    organization_id: uuid.UUID,
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    svc: AuthorizationService = Depends(_auth_svc),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> list[RoleResponse]:
    await svc.require_permission(
        user_id=principal.user_id,
        organization_id=organization_id,
        permission_code="roles.read",
    )
    roles = (
        (
            await session.execute(
                select(Role).where(Role.organization_id == organization_id).order_by(Role.name)
            )
        )
        .scalars()
        .all()
    )
    result: list[RoleResponse] = []
    for role in roles:
        codes = list(
            (
                await session.execute(
                    select(Permission.code)
                    .join(RolePermission, RolePermission.permission_id == Permission.id)
                    .where(RolePermission.role_id == role.id)
                )
            )
            .scalars()
            .all()
        )
        item = RoleResponse.model_validate(role)
        item.permission_codes = sorted(codes)
        result.append(item)
    return result


@router.post(
    "/organizations/{organization_id}/roles",
    response_model=RoleResponse,
    status_code=status.HTTP_201_CREATED,
)
async def post_role(
    organization_id: uuid.UUID,
    payload: RoleCreateRequest,
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    svc: AuthorizationService = Depends(_auth_svc),  # noqa: B008
) -> RoleResponse:
    role, codes = await svc.create_custom_role(
        organization_id=organization_id,
        payload=payload,
        actor_user_id=principal.user_id,
    )
    resp = RoleResponse.model_validate(role)
    resp.permission_codes = codes
    return resp


@router.patch(
    "/organizations/{organization_id}/roles/{role_id}",
    response_model=RoleResponse,
)
async def patch_role(
    organization_id: uuid.UUID,
    role_id: uuid.UUID,
    payload: RoleUpdateRequest,
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    svc: AuthorizationService = Depends(_auth_svc),  # noqa: B008
) -> RoleResponse:
    role = await svc.update_role(
        organization_id=organization_id,
        role_id=role_id,
        payload=payload,
        actor_user_id=principal.user_id,
    )
    return RoleResponse.model_validate(role)


@router.delete(
    "/organizations/{organization_id}/roles/{role_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_role(
    organization_id: uuid.UUID,
    role_id: uuid.UUID,
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    svc: AuthorizationService = Depends(_auth_svc),  # noqa: B008
) -> Response:
    await svc.delete_role(
        organization_id=organization_id,
        role_id=role_id,
        actor_user_id=principal.user_id,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post(
    "/organizations/{organization_id}/invitations",
    response_model=InvitationResponse,
    status_code=status.HTTP_201_CREATED,
)
async def post_invitation(
    organization_id: uuid.UUID,
    payload: InvitationCreateRequest,
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    svc: AuthorizationService = Depends(_auth_svc),  # noqa: B008
) -> InvitationResponse:
    inv = await svc.create_invitation(
        organization_id=organization_id,
        payload=payload,
        actor_user_id=principal.user_id,
    )
    return InvitationResponse.model_validate(inv)


@router.get(
    "/organizations/{organization_id}/invitations",
    response_model=list[InvitationResponse],
)
async def list_invitations(
    organization_id: uuid.UUID,
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    svc: AuthorizationService = Depends(_auth_svc),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> list[InvitationResponse]:
    await svc.require_permission(
        user_id=principal.user_id,
        organization_id=organization_id,
        permission_code="members.invite",
    )
    rows = (
        (
            await session.execute(
                select(OrganizationInvitation).where(
                    OrganizationInvitation.organization_id == organization_id
                )
            )
        )
        .scalars()
        .all()
    )
    return [InvitationResponse.model_validate(r) for r in rows]


@router.delete(
    "/organizations/{organization_id}/invitations/{invitation_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_invitation(
    organization_id: uuid.UUID,
    invitation_id: uuid.UUID,
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    svc: AuthorizationService = Depends(_auth_svc),  # noqa: B008
) -> Response:
    await svc.revoke_invitation(
        organization_id=organization_id,
        invitation_id=invitation_id,
        actor_user_id=principal.user_id,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
