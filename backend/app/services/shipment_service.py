"""Async business services for Customers, Shipments, Lifecycle, ETA, Exceptions & Delivery."""

import uuid
from datetime import UTC, datetime

from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import AppAPIError
from app.models.customer import Customer, CustomerAddress
from app.models.delivery_confirmation import DeliveryConfirmation
from app.models.delivery_exception import DeliveryException
from app.models.shipment import Shipment, ShipmentNumberCounter, ShipmentStatus
from app.models.shipment_assignment import ShipmentAssignment
from app.models.shipment_eta import ShipmentETAHistory
from app.models.shipment_event import ShipmentEvent
from app.models.shipment_stop import ShipmentStop, StopStatus, StopType
from app.models.vehicle import Vehicle
from app.models.vehicle_assignment import AssignmentStatus, VehicleAssignment
from app.models.vehicle_location import VehicleLocationEvent
from app.schemas.shipment import (
    CustomerAddressCreateRequest,
    CustomerCreateRequest,
    DeliveryConfirmRequest,
    DeliveryExceptionCreateRequest,
    ETAProposalCreateRequest,
    ShipmentCreateRequest,
    ShipmentSummaryResponse,
)
from app.services.delay_detection_service import evaluate_delivery_delay

# Permitted directed shipment lifecycle transitions
ALLOWED_SHIPMENT_TRANSITIONS: dict[ShipmentStatus, frozenset[ShipmentStatus]] = {
    ShipmentStatus.CREATED: frozenset({ShipmentStatus.ASSIGNED, ShipmentStatus.CANCELLED}),
    ShipmentStatus.ASSIGNED: frozenset(
        {
            ShipmentStatus.READY_FOR_PICKUP,
            ShipmentStatus.PICKED_UP,
            ShipmentStatus.CANCELLED,
        }
    ),
    ShipmentStatus.READY_FOR_PICKUP: frozenset(
        {ShipmentStatus.PICKED_UP, ShipmentStatus.CANCELLED}
    ),
    ShipmentStatus.PICKED_UP: frozenset(
        {
            ShipmentStatus.IN_TRANSIT,
            ShipmentStatus.AT_WAREHOUSE,
            ShipmentStatus.RETURN_IN_TRANSIT,
        }
    ),
    ShipmentStatus.IN_TRANSIT: frozenset(
        {
            ShipmentStatus.AT_WAREHOUSE,
            ShipmentStatus.OUT_FOR_DELIVERY,
            ShipmentStatus.DELIVERY_FAILED,
            ShipmentStatus.RETURN_IN_TRANSIT,
        }
    ),
    ShipmentStatus.AT_WAREHOUSE: frozenset(
        {
            ShipmentStatus.IN_TRANSIT,
            ShipmentStatus.OUT_FOR_DELIVERY,
            ShipmentStatus.RETURN_IN_TRANSIT,
        }
    ),
    ShipmentStatus.OUT_FOR_DELIVERY: frozenset(
        {
            ShipmentStatus.DELIVERED,
            ShipmentStatus.DELIVERY_FAILED,
            ShipmentStatus.RETURN_IN_TRANSIT,
        }
    ),
    ShipmentStatus.DELIVERY_FAILED: frozenset(
        {ShipmentStatus.OUT_FOR_DELIVERY, ShipmentStatus.RETURN_IN_TRANSIT}
    ),
    ShipmentStatus.RETURN_IN_TRANSIT: frozenset({ShipmentStatus.RETURNED}),
    ShipmentStatus.RETURNED: frozenset(),
    ShipmentStatus.DELIVERED: frozenset(),
    ShipmentStatus.CANCELLED: frozenset(),
}


def _utc_now() -> datetime:
    return datetime.now(UTC)


def _to_utc(dt: datetime | None) -> datetime | None:
    if dt is None:
        return None
    return dt.replace(tzinfo=UTC) if dt.tzinfo is None else dt.astimezone(UTC)


class ShipmentDomainService:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    # --- Customers & Addresses ---

    async def create_customer(
        self,
        *,
        organization_id: uuid.UUID,
        payload: CustomerCreateRequest,
        actor_user_id: uuid.UUID,
    ) -> Customer:
        cust = Customer(
            organization_id=organization_id,
            customer_code=payload.customer_code.strip().upper(),
            customer_type=payload.customer_type.value,
            customer_name=payload.customer_name.strip(),
            company_name=payload.company_name,
            email=str(payload.email) if payload.email else None,
            phone_number=payload.phone_number,
            alternate_phone_number=payload.alternate_phone_number,
            preferred_language=payload.preferred_language,
            preferred_contact_channel=payload.preferred_contact_channel.value,
            contact_restrictions=payload.contact_restrictions,
            created_by=actor_user_id,
            updated_by=actor_user_id,
        )
        self._session.add(cust)
        try:
            await self._session.commit()
            await self._session.refresh(cust)
            return cust
        except IntegrityError as exc:
            await self._session.rollback()
            raise AppAPIError(
                status_code=409,
                code="DUPLICATE_CUSTOMER_CODE",
                message=f"Customer code '{cust.customer_code}' already exists.",
            ) from exc

    async def get_customer(self, *, organization_id: uuid.UUID, customer_id: uuid.UUID) -> Customer:
        cust = (
            await self._session.execute(
                select(Customer).where(
                    Customer.id == customer_id,
                    Customer.organization_id == organization_id,
                    Customer.deleted_at.is_(None),
                )
            )
        ).scalar_one_or_none()
        if cust is None:
            raise AppAPIError(
                status_code=404, code="CUSTOMER_NOT_FOUND", message="Customer not found."
            )
        return cust

    async def add_customer_address(
        self,
        *,
        organization_id: uuid.UUID,
        customer_id: uuid.UUID,
        payload: CustomerAddressCreateRequest,
    ) -> CustomerAddress:
        await self.get_customer(organization_id=organization_id, customer_id=customer_id)
        addr = CustomerAddress(
            organization_id=organization_id,
            customer_id=customer_id,
            address_type=payload.address_type,
            address_label=payload.address_label,
            address_line_1=payload.address_line_1,
            address_line_2=payload.address_line_2,
            city=payload.city,
            district=payload.district,
            state=payload.state,
            country_code=payload.country_code.upper(),
            postal_code=payload.postal_code,
            latitude=payload.latitude,
            longitude=payload.longitude,
            delivery_instructions=payload.delivery_instructions,
            is_default=payload.is_default,
        )
        self._session.add(addr)
        await self._session.commit()
        await self._session.refresh(addr)
        return addr

    # --- Concurrency-safe shipment number generation ---

    async def _next_shipment_number(self, organization_id: uuid.UUID) -> str:
        counter = (
            await self._session.execute(
                select(ShipmentNumberCounter).where(
                    ShipmentNumberCounter.organization_id == organization_id
                )
            )
        ).scalar_one_or_none()
        if counter is None:
            counter = ShipmentNumberCounter(organization_id=organization_id, last_number=1)
            self._session.add(counter)
        else:
            counter.last_number += 1
        await self._session.flush()
        return f"SHP-{counter.last_number:06d}"

    # --- Shipments & Lifecycle ---

    async def create_shipment(
        self,
        *,
        organization_id: uuid.UUID,
        payload: ShipmentCreateRequest,
        actor_user_id: uuid.UUID,
    ) -> Shipment:
        await self.get_customer(organization_id=organization_id, customer_id=payload.customer_id)
        if (
            payload.scheduled_pickup_at
            and payload.promised_delivery_at
            and _to_utc(payload.promised_delivery_at) < _to_utc(payload.scheduled_pickup_at)  # type: ignore[operator]
        ):
            raise AppAPIError(
                status_code=422,
                code="INVALID_DELIVERY_DATE",
                message="promised_delivery_at cannot be earlier than scheduled_pickup_at.",
            )

        number = (
            payload.shipment_number.strip().upper()
            if payload.shipment_number
            else await self._next_shipment_number(organization_id)
        )
        shipment = Shipment(
            organization_id=organization_id,
            shipment_number=number,
            external_reference=payload.external_reference,
            customer_id=payload.customer_id,
            shipment_type=payload.shipment_type.value,
            shipment_status=ShipmentStatus.CREATED.value,
            priority=payload.priority.value,
            cargo_description=payload.cargo_description,
            package_count=payload.package_count,
            total_weight_kg=payload.total_weight_kg,
            total_volume_m3=payload.total_volume_m3,
            scheduled_pickup_at=_to_utc(payload.scheduled_pickup_at),
            promised_delivery_at=_to_utc(payload.promised_delivery_at),
            original_eta=_to_utc(payload.promised_delivery_at),
            current_eta=_to_utc(payload.promised_delivery_at),
            special_instructions=payload.special_instructions,
            created_by=actor_user_id,
            updated_by=actor_user_id,
        )
        self._session.add(shipment)
        try:
            await self._session.flush()
            for stop in payload.stops:
                self._session.add(
                    ShipmentStop(
                        organization_id=organization_id,
                        shipment_id=shipment.id,
                        stop_sequence=stop.stop_sequence,
                        stop_type=stop.stop_type.value,
                        depot_id=stop.depot_id,
                        warehouse_id=stop.warehouse_id,
                        address_snapshot=stop.address_snapshot,
                        city=stop.city,
                        state=stop.state,
                        latitude=stop.latitude,
                        longitude=stop.longitude,
                        planned_arrival_at=stop.planned_arrival_at,
                        planned_departure_at=stop.planned_departure_at,
                        instructions=stop.instructions,
                    )
                )
            self._session.add(
                ShipmentEvent(
                    organization_id=organization_id,
                    shipment_id=shipment.id,
                    event_type="SHIPMENT_CREATED",
                    new_status=ShipmentStatus.CREATED.value,
                    event_description=f"Shipment {number} created.",
                    event_source="MANUAL",
                    actor_id=actor_user_id,
                )
            )
            await self._session.commit()
            await self._session.refresh(shipment)
            return shipment
        except IntegrityError as exc:
            await self._session.rollback()
            raise AppAPIError(
                status_code=409,
                code="DUPLICATE_SHIPMENT_NUMBER",
                message=f"Shipment number '{number}' already exists in this organization.",
            ) from exc

    async def get_shipment(self, *, organization_id: uuid.UUID, shipment_id: uuid.UUID) -> Shipment:
        row = (
            await self._session.execute(
                select(Shipment).where(
                    Shipment.id == shipment_id,
                    Shipment.organization_id == organization_id,
                )
            )
        ).scalar_one_or_none()
        if row is None:
            raise AppAPIError(
                status_code=404, code="SHIPMENT_NOT_FOUND", message="Shipment not found."
            )
        return row

    async def transition_status(
        self,
        *,
        organization_id: uuid.UUID,
        shipment_id: uuid.UUID,
        target: ShipmentStatus,
        actor_user_id: uuid.UUID,
        reason: str | None = None,
        location_description: str | None = None,
        idempotency_key: str | None = None,
    ) -> Shipment:
        if idempotency_key:
            existing_evt = (
                await self._session.execute(
                    select(ShipmentEvent).where(
                        ShipmentEvent.organization_id == organization_id,
                        ShipmentEvent.idempotency_key == idempotency_key,
                    )
                )
            ).scalar_one_or_none()
            if existing_evt is not None:
                return await self.get_shipment(
                    organization_id=organization_id, shipment_id=shipment_id
                )

        ship = await self.get_shipment(organization_id=organization_id, shipment_id=shipment_id)
        current = ShipmentStatus(ship.shipment_status)
        allowed = ALLOWED_SHIPMENT_TRANSITIONS.get(current, frozenset())
        if target not in allowed:
            raise AppAPIError(
                status_code=409,
                code="INVALID_SHIPMENT_TRANSITION",
                message=f"Cannot transition shipment from {current.value} to {target.value}.",
            )

        now = _utc_now()
        ship.shipment_status = target.value
        ship.updated_by = actor_user_id
        ship.updated_at = now
        ship.revision += 1
        if target == ShipmentStatus.PICKED_UP and ship.actual_pickup_at is None:
            ship.actual_pickup_at = now
        if target == ShipmentStatus.DELIVERED:
            ship.actual_delivery_at = now
        if target == ShipmentStatus.CANCELLED:
            ship.cancelled_at = now

        self._session.add(
            ShipmentEvent(
                organization_id=organization_id,
                shipment_id=ship.id,
                event_type=f"STATUS_{target.value}",
                previous_status=current.value,
                new_status=target.value,
                event_description=reason or f"Status transitioned to {target.value}.",
                event_source="MANUAL",
                actor_id=actor_user_id,
                location_description=location_description,
                idempotency_key=idempotency_key,
            )
        )
        await self._session.commit()
        await self._session.refresh(ship)
        return ship

    # --- Assignments (linking Task 06 VehicleAssignment + capacity check) ---

    async def assign_shipment(
        self,
        *,
        organization_id: uuid.UUID,
        shipment_id: uuid.UUID,
        vehicle_assignment_id: uuid.UUID,
        actor_user_id: uuid.UUID,
        reassignment_reason: str | None = None,
    ) -> ShipmentAssignment:
        ship = await self.get_shipment(organization_id=organization_id, shipment_id=shipment_id)
        va = (
            await self._session.execute(
                select(VehicleAssignment).where(
                    VehicleAssignment.id == vehicle_assignment_id,
                    VehicleAssignment.organization_id == organization_id,
                    VehicleAssignment.assignment_status == AssignmentStatus.ACTIVE.value,
                )
            )
        ).scalar_one_or_none()
        if va is None:
            raise AppAPIError(
                status_code=409,
                code="INVALID_VEHICLE_ASSIGNMENT",
                message="Active vehicle assignment not found in this organization.",
            )
        vehicle = (
            await self._session.execute(select(Vehicle).where(Vehicle.id == va.vehicle_id))
        ).scalar_one()
        if vehicle.capacity_kg and ship.total_weight_kg:
            existing_load = float(
                (
                    await self._session.execute(
                        select(func.coalesce(func.sum(Shipment.total_weight_kg), 0.0))
                        .join(ShipmentAssignment, ShipmentAssignment.shipment_id == Shipment.id)
                        .where(
                            ShipmentAssignment.organization_id == organization_id,
                            ShipmentAssignment.vehicle_assignment_id == va.id,
                            ShipmentAssignment.assignment_status == "ACTIVE",
                        )
                    )
                ).scalar_one()
                or 0.0
            )
            if existing_load + ship.total_weight_kg > vehicle.capacity_kg:
                raise AppAPIError(
                    status_code=409,
                    code="VEHICLE_CAPACITY_EXCEEDED",
                    message="Assigned cargo weight exceeds vehicle capacity.",
                )

        sa_rec = ShipmentAssignment(
            organization_id=organization_id,
            shipment_id=ship.id,
            vehicle_assignment_id=va.id,
            assignment_status="ACTIVE",
            assigned_by=actor_user_id,
            started_at=_utc_now(),
            reassignment_reason=reassignment_reason,
        )
        self._session.add(sa_rec)
        if ship.shipment_status == ShipmentStatus.CREATED.value:
            ship.shipment_status = ShipmentStatus.ASSIGNED.value
        self._session.add(
            ShipmentEvent(
                organization_id=organization_id,
                shipment_id=ship.id,
                event_type="VEHICLE_ASSIGNED",
                new_status=ship.shipment_status,
                event_description="Assigned to active driver-vehicle assignment.",
                event_source="MANUAL",
                actor_id=actor_user_id,
            )
        )
        await self._session.commit()
        await self._session.refresh(sa_rec)
        return sa_rec

    # --- ETA Proposals & Confirmations ---

    async def propose_eta(
        self,
        *,
        organization_id: uuid.UUID,
        shipment_id: uuid.UUID,
        payload: ETAProposalCreateRequest,
        actor_user_id: uuid.UUID,
    ) -> ShipmentETAHistory:
        ship = await self.get_shipment(organization_id=organization_id, shipment_id=shipment_id)
        proposed_utc = _to_utc(payload.proposed_eta)
        deadline_utc = _to_utc(ship.promised_delivery_at)
        delay_min: int | None = None
        if deadline_utc is not None and proposed_utc is not None:
            delay_min = max(0, round((proposed_utc - deadline_utc).total_seconds() / 60))
        rec = ShipmentETAHistory(
            organization_id=organization_id,
            shipment_id=ship.id,
            previous_eta=_to_utc(ship.current_eta),
            proposed_eta=proposed_utc,
            eta_source=payload.eta_source,
            change_reason=payload.change_reason,
            delay_minutes=delay_min,
            confirmation_status="PROPOSED",
            proposed_by=actor_user_id,
        )
        self._session.add(rec)
        await self._session.commit()
        await self._session.refresh(rec)
        return rec

    async def confirm_eta_proposal(
        self,
        *,
        organization_id: uuid.UUID,
        shipment_id: uuid.UUID,
        proposal_id: uuid.UUID,
        actor_user_id: uuid.UUID,
    ) -> ShipmentETAHistory:
        ship = await self.get_shipment(organization_id=organization_id, shipment_id=shipment_id)
        rec = (
            await self._session.execute(
                select(ShipmentETAHistory).where(
                    ShipmentETAHistory.id == proposal_id,
                    ShipmentETAHistory.shipment_id == shipment_id,
                    ShipmentETAHistory.organization_id == organization_id,
                )
            )
        ).scalar_one_or_none()
        if rec is None:
            raise AppAPIError(
                status_code=404, code="ETA_PROPOSAL_NOT_FOUND", message="ETA proposal not found."
            )
        now = _utc_now()
        rec.confirmation_status = "CONFIRMED"
        rec.revised_eta = rec.proposed_eta
        rec.confirmed_by = actor_user_id
        rec.confirmed_at = now
        # Never overwrite original_eta!
        ship.current_eta = rec.proposed_eta
        self._session.add(
            ShipmentEvent(
                organization_id=organization_id,
                shipment_id=ship.id,
                event_type="ETA_UPDATED",
                event_description=f"ETA confirmed ({rec.delay_minutes or 0} min delay).",
                event_source="MANUAL",
                actor_id=actor_user_id,
            )
        )
        await self._session.commit()
        await self._session.refresh(rec)
        return rec

    # --- Delivery Exceptions ---

    async def create_exception(
        self,
        *,
        organization_id: uuid.UUID,
        shipment_id: uuid.UUID,
        payload: DeliveryExceptionCreateRequest,
        actor_user_id: uuid.UUID,
    ) -> DeliveryException:
        await self.get_shipment(organization_id=organization_id, shipment_id=shipment_id)
        exc = DeliveryException(
            organization_id=organization_id,
            shipment_id=shipment_id,
            exception_type=payload.exception_type,
            severity=payload.severity,
            description=payload.description,
            reported_by=actor_user_id,
        )
        self._session.add(exc)
        self._session.add(
            ShipmentEvent(
                organization_id=organization_id,
                shipment_id=shipment_id,
                event_type="DELAY_REPORTED",
                event_description=payload.description[:350],
                event_source="MANUAL",
                actor_id=actor_user_id,
            )
        )
        await self._session.commit()
        await self._session.refresh(exc)
        return exc

    # --- Delivery Confirmation ---

    async def confirm_delivery(
        self,
        *,
        organization_id: uuid.UUID,
        shipment_id: uuid.UUID,
        payload: DeliveryConfirmRequest,
        actor_user_id: uuid.UUID,
    ) -> DeliveryConfirmation:
        ship = await self.get_shipment(organization_id=organization_id, shipment_id=shipment_id)
        if ship.shipment_status not in {
            ShipmentStatus.OUT_FOR_DELIVERY.value,
            ShipmentStatus.IN_TRANSIT.value,
            ShipmentStatus.PICKED_UP.value,
        }:
            raise AppAPIError(
                status_code=409,
                code="DELIVERY_BEFORE_PICKUP",
                message=f"Cannot confirm delivery while shipment is {ship.shipment_status}.",
            )
        stop = (
            await self._session.execute(
                select(ShipmentStop).where(
                    ShipmentStop.id == payload.delivery_stop_id,
                    ShipmentStop.shipment_id == shipment_id,
                    ShipmentStop.organization_id == organization_id,
                )
            )
        ).scalar_one_or_none()
        if stop is None:
            raise AppAPIError(
                status_code=404, code="STOP_NOT_FOUND", message="Delivery stop not found."
            )
        dup = (
            await self._session.execute(
                select(DeliveryConfirmation.id).where(
                    DeliveryConfirmation.shipment_id == shipment_id,
                    DeliveryConfirmation.delivery_stop_id == stop.id,
                )
            )
        ).scalar_one_or_none()
        if dup is not None:
            raise AppAPIError(
                status_code=409,
                code="DUPLICATE_DELIVERY_CONFIRMATION",
                message="Delivery stop has already been confirmed.",
            )

        now = _utc_now()
        conf = DeliveryConfirmation(
            organization_id=organization_id,
            shipment_id=shipment_id,
            delivery_stop_id=stop.id,
            confirmation_method=payload.confirmation_method,
            delivery_status="DELIVERED",
            delivered_at=now,
            confirmed_by=actor_user_id,
            recipient_reference=payload.recipient_reference,
            proof_reference=payload.proof_reference,
            delivery_notes=payload.delivery_notes,
        )
        self._session.add(conf)
        stop.stop_status = StopStatus.COMPLETED.value
        stop.actual_arrival_at = now
        await self._session.flush()

        # Check remaining DELIVERY stops before marking shipment DELIVERED
        remaining = int(
            (
                await self._session.execute(
                    select(func.count(ShipmentStop.id)).where(
                        ShipmentStop.shipment_id == shipment_id,
                        ShipmentStop.stop_type == StopType.DELIVERY.value,
                        ShipmentStop.stop_status != StopStatus.COMPLETED.value,
                    )
                )
            ).scalar_one()
            or 0
        )
        if remaining == 0:
            ship.shipment_status = ShipmentStatus.DELIVERED.value
            ship.actual_delivery_at = now

        self._session.add(
            ShipmentEvent(
                organization_id=organization_id,
                shipment_id=shipment_id,
                event_type="DELIVERY_COMPLETED",
                new_status=ship.shipment_status,
                event_description=f"Delivery confirmed for stop {stop.stop_sequence}.",
                event_source="MANUAL",
                actor_id=actor_user_id,
                related_stop_id=stop.id,
            )
        )
        await self._session.commit()
        await self._session.refresh(conf)
        return conf

    # --- Dashboard Metrics Summary ---

    async def get_summary(self, *, organization_id: uuid.UUID) -> ShipmentSummaryResponse:
        rows = list(
            (
                await self._session.execute(
                    select(Shipment).where(Shipment.organization_id == organization_id)
                )
            )
            .scalars()
            .all()
        )
        open_exc = int(
            (
                await self._session.execute(
                    select(func.count(DeliveryException.id)).where(
                        DeliveryException.organization_id == organization_id,
                        DeliveryException.exception_status.in_(
                            ["OPEN", "ACKNOWLEDGED", "IN_PROGRESS"]
                        ),
                    )
                )
            ).scalar_one()
            or 0
        )
        at_risk = delayed = overdue = on_time_deliv = late_deliv = 0
        delay_samples: list[int] = []
        for s in rows:
            ev = evaluate_delivery_delay(
                shipment_status=s.shipment_status,
                promised_delivery_at=s.promised_delivery_at,
                current_eta=s.current_eta,
                actual_delivery_at=s.actual_delivery_at,
            )
            if ev.risk_status == "AT_RISK":
                at_risk += 1
            elif ev.risk_status == "DELAYED":
                delayed += 1
            elif ev.risk_status == "OVERDUE":
                overdue += 1
            elif ev.risk_status == "DELIVERED_ON_TIME":
                on_time_deliv += 1
            elif ev.risk_status == "DELIVERED_LATE":
                late_deliv += 1
            if ev.delay_minutes is not None and ev.delay_minutes > 0:
                delay_samples.append(ev.delay_minutes)

        denom = on_time_deliv + late_deliv
        on_time_pct = round((on_time_deliv / denom) * 100, 1) if denom > 0 else None
        avg_delay = round(sum(delay_samples) / len(delay_samples), 1) if delay_samples else None

        return ShipmentSummaryResponse(
            total_shipments=len(rows),
            created_shipments=sum(1 for s in rows if s.shipment_status == "CREATED"),
            assigned_shipments=sum(1 for s in rows if s.shipment_status == "ASSIGNED"),
            in_transit_shipments=sum(1 for s in rows if s.shipment_status == "IN_TRANSIT"),
            at_risk_shipments=at_risk,
            delayed_shipments=delayed,
            overdue_shipments=overdue,
            out_for_delivery_shipments=sum(
                1 for s in rows if s.shipment_status == "OUT_FOR_DELIVERY"
            ),
            delivered_shipments=sum(1 for s in rows if s.shipment_status == "DELIVERED"),
            failed_deliveries=sum(1 for s in rows if s.shipment_status == "DELIVERY_FAILED"),
            cancelled_shipments=sum(1 for s in rows if s.shipment_status == "CANCELLED"),
            returned_shipments=sum(1 for s in rows if s.shipment_status == "RETURNED"),
            on_time_delivery_percentage=on_time_pct,
            average_confirmed_delay_minutes=avg_delay,
            open_delivery_exceptions=open_exc,
        )

    async def get_latest_vehicle_location_for_shipment(
        self, *, organization_id: uuid.UUID, shipment_id: uuid.UUID
    ) -> dict | None:
        sa_rec = (
            await self._session.execute(
                select(ShipmentAssignment)
                .where(
                    ShipmentAssignment.organization_id == organization_id,
                    ShipmentAssignment.shipment_id == shipment_id,
                    ShipmentAssignment.assignment_status == "ACTIVE",
                )
                .limit(1)
            )
        ).scalar_one_or_none()
        if sa_rec is None:
            return None
        va = (
            await self._session.execute(
                select(VehicleAssignment).where(
                    VehicleAssignment.id == sa_rec.vehicle_assignment_id
                )
            )
        ).scalar_one_or_none()
        if va is None:
            return None
        loc = (
            await self._session.execute(
                select(VehicleLocationEvent)
                .where(
                    VehicleLocationEvent.organization_id == organization_id,
                    VehicleLocationEvent.vehicle_id == va.vehicle_id,
                )
                .order_by(VehicleLocationEvent.recorded_at.desc())
                .limit(1)
            )
        ).scalar_one_or_none()
        if loc is None:
            return None
        return {
            "latitude": loc.latitude,
            "longitude": loc.longitude,
            "recorded_at": loc.recorded_at.isoformat(),
            "location_source": loc.location_source,
        }
