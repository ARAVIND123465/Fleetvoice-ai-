"""Authorized tenant-scoped ShipmentLookupService for Voice AI integration."""

import uuid
from dataclasses import dataclass
from typing import Any

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.shipment import Shipment
from app.services.delay_detection_service import evaluate_delivery_delay


@dataclass(frozen=True)
class ShipmentLookupResult:
    found: bool
    confirmation_required: bool
    data: dict[str, Any] | None = None
    message: str = ""


class ShipmentLookupService:
    """Requires trusted backend session organization_id — never LLM-supplied tenant IDs."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def get_shipment_by_reference(
        self, *, organization_id: uuid.UUID, shipment_number: str
    ) -> ShipmentLookupResult:
        norm = shipment_number.strip().upper()
        ship = (
            await self._session.execute(
                select(Shipment).where(
                    Shipment.organization_id == organization_id,
                    Shipment.shipment_number == norm,
                )
            )
        ).scalar_one_or_none()
        if ship is None:
            return ShipmentLookupResult(
                found=False,
                confirmation_required=True,
                message="Shipment reference not found; please confirm the exact shipment number.",
            )
        delay = evaluate_delivery_delay(
            shipment_status=ship.shipment_status,
            promised_delivery_at=ship.promised_delivery_at,
            current_eta=ship.current_eta,
            actual_delivery_at=ship.actual_delivery_at,
        )
        return ShipmentLookupResult(
            found=True,
            confirmation_required=False,
            data={
                "shipment_id": str(ship.id),
                "shipment_number": ship.shipment_number,
                "shipment_status": ship.shipment_status,
                "current_eta": ship.current_eta.isoformat() if ship.current_eta else None,
                "risk_status": delay.risk_status,
                "delay_minutes": delay.delay_minutes,
            },
        )
