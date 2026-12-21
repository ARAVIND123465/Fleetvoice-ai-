"""Deterministic action allowlist, permission checks & execution-block policies."""

from typing import Any

from app.schemas.agent import ActionType, ProposedAction

# Strict mapping: ONLY these action types may be proposed, mapped to exact RBAC permissions
ACTION_PERMISSION_MAP: dict[ActionType, str] = {
    ActionType.LOOKUP_SHIPMENT: "shipments:read",
    ActionType.CREATE_INCIDENT: "incidents:write",
    ActionType.REQUEST_RECOVERY: "incidents:recover",
    ActionType.REQUEST_REPLACEMENT_VEHICLE: "fleet:dispatch",
    ActionType.UPDATE_ETA: "shipments:update_eta",
    ActionType.NOTIFY_DISPATCHER: "operations:notify_dispatcher",
    ActionType.NOTIFY_CUSTOMER: "customers:notify",
    ActionType.ESCALATE_TO_HUMAN: "operations:escalate",
}

# Actions disallowed from operational proposals in unauthenticated Public Let's Talk demo mode
PUBLIC_DEMO_RESTRICTED_ACTIONS: frozenset[ActionType] = frozenset(
    {
        ActionType.CREATE_INCIDENT,
        ActionType.REQUEST_RECOVERY,
        ActionType.REQUEST_REPLACEMENT_VEHICLE,
        ActionType.UPDATE_ETA,
        ActionType.NOTIFY_CUSTOMER,
    }
)


def sanitize_action_parameters(params: dict[str, Any]) -> dict[str, Any]:
    """Strip unsafe or unvalidated nested fields from action parameters."""
    safe: dict[str, Any] = {}
    for key, val in params.items():
        k_clean = str(key).strip()[:48]
        if not k_clean or val is None:
            continue
        if isinstance(val, (str, int, float, bool)):
            safe[k_clean] = str(val)[:200] if isinstance(val, str) else val
    return safe


def validate_and_constrain_actions(
    raw_actions: list[dict[str, Any]],
    *,
    execution_enabled: bool,
    public_demo_mode: bool,
) -> list[dict[str, Any]]:
    """Enforce action allowlist, execution disablement & public demo boundaries.

    Even if upstream config sets execution_enabled=True in a future release, AI Task 08
    strictly forbids real execution: actions only stay `proposed`, `awaiting_approval`,
    or `blocked`.
    """
    _ = execution_enabled  # Explicitly ignored for execution in AI Task 08
    sanitized: list[dict[str, Any]] = []

    for item in raw_actions:
        raw_type = str(item.get("action_type", "")).strip().upper()
        try:
            action_type = ActionType(raw_type)
        except ValueError:
            continue

        expected_perm = ACTION_PERMISSION_MAP[action_type]
        blocked_in_demo = public_demo_mode and action_type in PUBLIC_DEMO_RESTRICTED_ACTIONS
        status = "blocked" if blocked_in_demo else "proposed"

        validated = ProposedAction(
            action_id=str(item.get("action_id", f"act_{len(sanitized) + 1}"))[:64],
            action_type=action_type,
            description=str(item.get("description", action_type.value))[:300],
            parameters=sanitize_action_parameters(dict(item.get("parameters") or {})),
            required_permission=expected_perm,
            requires_approval=bool(item.get("requires_approval", True)),
            status=status,
        )
        sanitized.append(validated.model_dump())

    return sanitized
