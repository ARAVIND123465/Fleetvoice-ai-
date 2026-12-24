"""Deterministic delivery delay detection service with controllable clock support."""

from dataclasses import dataclass
from datetime import UTC, datetime

from app.models.shipment import ShipmentStatus
from app.schemas.shipment import DeliveryRisk


def _to_utc(dt: datetime | None) -> datetime | None:
    if dt is None:
        return None
    if dt.tzinfo is None:
        return dt.replace(tzinfo=UTC)
    return dt.astimezone(UTC)


@dataclass(frozen=True)
class DelayEvaluation:
    risk_status: DeliveryRisk
    delay_minutes: int | None
    reason: str


def evaluate_delivery_delay(
    *,
    shipment_status: str,
    promised_delivery_at: datetime | None,
    current_eta: datetime | None,
    actual_delivery_at: datetime | None,
    now: datetime | None = None,
    at_risk_threshold_minutes: int = 30,
) -> DelayEvaluation:
    """Compute deterministic risk status & delay duration without inventing missing timings."""
    ref_now = _to_utc(now) or datetime.now(UTC)
    deadline = _to_utc(promised_delivery_at)
    eta = _to_utc(current_eta)
    delivered = _to_utc(actual_delivery_at)

    if shipment_status in {ShipmentStatus.CANCELLED.value, ShipmentStatus.RETURNED.value}:
        return DelayEvaluation(
            risk_status="UNKNOWN",
            delay_minutes=None,
            reason=f"Shipment is {shipment_status}; delay risk not applicable.",
        )

    if deadline is None:
        return DelayEvaluation(
            risk_status="UNKNOWN",
            delay_minutes=None,
            reason="Promised delivery deadline is missing.",
        )

    if shipment_status == ShipmentStatus.DELIVERED.value and delivered is not None:
        diff_min = round((delivered - deadline).total_seconds() / 60)
        if diff_min > 0:
            return DelayEvaluation(
                risk_status="DELIVERED_LATE",
                delay_minutes=diff_min,
                reason=f"Delivered {diff_min} minutes after promised deadline.",
            )
        return DelayEvaluation(
            risk_status="DELIVERED_ON_TIME",
            delay_minutes=0,
            reason="Delivered on or before promised deadline.",
        )

    if ref_now > deadline:
        overdue_min = round((ref_now - deadline).total_seconds() / 60)
        return DelayEvaluation(
            risk_status="OVERDUE",
            delay_minutes=overdue_min,
            reason=f"Shipment is undelivered {overdue_min} minutes past deadline.",
        )

    if eta is None:
        return DelayEvaluation(
            risk_status="UNKNOWN",
            delay_minutes=None,
            reason="Current ETA is missing.",
        )

    eta_diff_min = round((eta - deadline).total_seconds() / 60)
    if eta_diff_min > 0:
        return DelayEvaluation(
            risk_status="DELAYED",
            delay_minutes=eta_diff_min,
            reason=f"Confirmed ETA is {eta_diff_min} minutes after promised deadline.",
        )

    remaining_buffer = round((deadline - eta).total_seconds() / 60)
    if remaining_buffer <= at_risk_threshold_minutes:
        return DelayEvaluation(
            risk_status="AT_RISK",
            delay_minutes=0,
            reason=f"ETA buffer ({remaining_buffer} min) is within risk threshold.",
        )

    return DelayEvaluation(
        risk_status="ON_TIME",
        delay_minutes=0,
        reason="Confirmed ETA is safely ahead of promised deadline.",
    )
