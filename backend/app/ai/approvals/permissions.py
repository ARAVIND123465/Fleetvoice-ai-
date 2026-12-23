"""Development reviewer authorization, role-permission matrix & HMAC token verification.

NOTE:
Production authentication and multi-tenant authorization are postponed to later phases.
Development reviewer tokens are strictly disabled when APP_ENV == "production".
A platform Super Admin NEVER automatically receives customer operational approval permissions.
"""

import base64
import hashlib
import hmac
import json
import secrets
import time

from app.ai.approvals.exceptions import ApprovalForbiddenError, ApprovalUnauthorizedError
from app.ai.approvals.schemas import ApprovalPermission, ReviewerPrincipal, ReviewerRole
from app.core.config import Settings

ROLE_PERMISSIONS: dict[ReviewerRole, frozenset[ApprovalPermission]] = {
    ReviewerRole.ORGANIZATION_OWNER: frozenset(ApprovalPermission),
    ReviewerRole.ORGANIZATION_ADMIN: frozenset(
        {
            ApprovalPermission.READ,
            ApprovalPermission.REVIEW,
            ApprovalPermission.APPROVE_RECOVERY,
            ApprovalPermission.APPROVE_VEHICLE_ASSIGNMENT,
            ApprovalPermission.APPROVE_ETA_UPDATE,
            ApprovalPermission.APPROVE_COMMUNICATION,
            ApprovalPermission.APPROVE_EXPENDITURE,
            ApprovalPermission.APPROVE_INCIDENT_RESOLUTION,
            ApprovalPermission.ESCALATE,
        }
    ),
    ReviewerRole.FLEET_OPERATIONS_MANAGER: frozenset(
        {
            ApprovalPermission.READ,
            ApprovalPermission.REVIEW,
            ApprovalPermission.APPROVE_RECOVERY,
            ApprovalPermission.APPROVE_VEHICLE_ASSIGNMENT,
            ApprovalPermission.APPROVE_ETA_UPDATE,
            ApprovalPermission.APPROVE_COMMUNICATION,
            ApprovalPermission.APPROVE_INCIDENT_RESOLUTION,
            ApprovalPermission.ESCALATE,
        }
    ),
    ReviewerRole.DISPATCHER: frozenset(
        {
            ApprovalPermission.READ,
            ApprovalPermission.REVIEW,
            ApprovalPermission.APPROVE_RECOVERY,
            ApprovalPermission.APPROVE_VEHICLE_ASSIGNMENT,
            ApprovalPermission.APPROVE_ETA_UPDATE,
            ApprovalPermission.APPROVE_COMMUNICATION,
            ApprovalPermission.ESCALATE,
        }
    ),
    ReviewerRole.INCIDENT_MANAGER: frozenset(
        {
            ApprovalPermission.READ,
            ApprovalPermission.REVIEW,
            ApprovalPermission.APPROVE_RECOVERY,
            ApprovalPermission.APPROVE_INCIDENT_RESOLUTION,
            ApprovalPermission.ESCALATE,
        }
    ),
    ReviewerRole.FINANCE_APPROVER: frozenset(
        {
            ApprovalPermission.READ,
            ApprovalPermission.REVIEW,
            ApprovalPermission.APPROVE_EXPENDITURE,
            ApprovalPermission.ESCALATE,
        }
    ),
    ReviewerRole.SECURITY_REVIEWER: frozenset(
        {
            ApprovalPermission.READ,
            ApprovalPermission.REVIEW,
            ApprovalPermission.ESCALATE,
        }
    ),
    # Explicitly ZERO customer operational approval permissions for Platform Super Admin
    ReviewerRole.PLATFORM_SUPER_ADMIN: frozenset(),
}


def get_permissions_for_role(role: ReviewerRole) -> list[ApprovalPermission]:
    """Return deterministic permissions assigned by the server to a reviewer role."""
    return sorted(ROLE_PERMISSIONS.get(role, frozenset()), key=lambda p: p.value)


def has_permission(principal: ReviewerPrincipal, permission: ApprovalPermission) -> bool:
    """Verify explicit permission membership on a server-verified ReviewerPrincipal."""
    allowed = ROLE_PERMISSIONS.get(principal.role, frozenset())
    return permission in allowed and permission in set(principal.permissions)


def require_permission(principal: ReviewerPrincipal, permission: ApprovalPermission) -> None:
    """Fail closed with 403 if the reviewer lacks the explicit approval permission."""
    if principal.role == ReviewerRole.PLATFORM_SUPER_ADMIN:
        raise ApprovalForbiddenError(
            "Platform Super Admin does not automatically hold customer operational "
            "approval permissions."
        )
    if not has_permission(principal, permission):
        raise ApprovalForbiddenError(
            f"Reviewer role '{principal.role.value}' lacks required permission "
            f"'{permission.value}'."
        )


class DevReviewerAuthManager:
    """Issues and verifies short-lived HMAC-signed development reviewer tokens.

    Automatically disabled in production (`APP_ENV == "production"`).
    """

    def __init__(self, settings: Settings) -> None:
        self._settings = settings
        self._secret = (
            settings.APPROVAL_DEV_REVIEWER_SECRET.strip()
            or f"dev-ephemeral-{secrets.token_urlsafe(24)}"
        )

    def _ensure_dev_enabled(self) -> None:
        if self._settings.APP_ENV == "production":
            raise ApprovalForbiddenError(
                "Development reviewer authorization is disabled in production."
            )

    def _sign(self, payload_b64: str) -> str:
        digest = hmac.new(
            self._secret.encode("utf-8"),
            payload_b64.encode("utf-8"),
            hashlib.sha256,
        ).digest()
        return base64.urlsafe_b64encode(digest).decode("ascii").rstrip("=")

    def issue_token(
        self,
        *,
        reviewer_id: str,
        display_name: str,
        role: ReviewerRole,
    ) -> tuple[str, ReviewerPrincipal]:
        """Mint a short-lived server-signed development reviewer credential."""
        self._ensure_dev_enabled()
        now = int(time.time())
        exp = now + self._settings.APPROVAL_DEV_REVIEWER_TTL_SECONDS
        permissions = get_permissions_for_role(role)
        principal = ReviewerPrincipal(
            reviewer_id=reviewer_id,
            display_name=display_name,
            role=role,
            permissions=permissions,
            scope="internal_dev",
            issued_at_epoch=now,
            expires_at_epoch=exp,
        )
        raw = json.dumps(principal.model_dump(mode="json"), separators=(",", ":")).encode("utf-8")
        payload_b64 = base64.urlsafe_b64encode(raw).decode("ascii").rstrip("=")
        sig = self._sign(payload_b64)
        return f"fvr1.{payload_b64}.{sig}", principal

    def verify_token(self, token: str | None) -> ReviewerPrincipal:
        """Verify HMAC signature, scope, and expiration; reject public demo tokens."""
        self._ensure_dev_enabled()
        if not token or not token.strip():
            raise ApprovalUnauthorizedError("Missing X-Reviewer-Token credential.")

        stripped = token.strip()
        if stripped.startswith("demo_") or not stripped.startswith("fvr1."):
            raise ApprovalUnauthorizedError(
                "Invalid or public demo token cannot access internal approval workflows."
            )

        parts = stripped.split(".")
        if len(parts) != 3:
            raise ApprovalUnauthorizedError("Malformed reviewer authorization token.")

        _, payload_b64, presented_sig = parts
        expected_sig = self._sign(payload_b64)
        if not hmac.compare_digest(expected_sig, presented_sig):
            raise ApprovalUnauthorizedError("Reviewer authorization token signature mismatch.")

        padding = "=" * (-len(payload_b64) % 4)
        try:
            data = json.loads(base64.urlsafe_b64decode(payload_b64 + padding).decode("utf-8"))
            principal = ReviewerPrincipal.model_validate(data)
        except Exception as exc:
            raise ApprovalUnauthorizedError("Corrupted reviewer authorization payload.") from exc

        if principal.scope != "internal_dev":
            raise ApprovalUnauthorizedError("Reviewer token scope is not authorized.")
        if int(time.time()) >= principal.expires_at_epoch:
            raise ApprovalUnauthorizedError("Reviewer authorization token has expired.")

        # Always re-derive permissions from server matrix (never trust token-injected perms)
        return principal.model_copy(
            update={"permissions": get_permissions_for_role(principal.role)}
        )
