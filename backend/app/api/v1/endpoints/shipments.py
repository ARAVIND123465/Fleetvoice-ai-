"""Protected Customer, Shipment, Tracking, ETA, Exception & Delivery Confirmation APIs."""

import uuid

from fastapi import APIRouter, Depends, Header, Query, Response, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.v1.endpoints.voice_agents import _resolve_org_id
from app.core.tenancy import AuthenticatedPrincipal
from app.db.async_session import get_async_db
from app.dependencies.organization import get_current_principal
from app.models.customer import Customer, CustomerAddress
from app.models.delivery_exception import DeliveryException
from app.models.shipment import Shipment, ShipmentStatus
from app.models.shipment_eta import ShipmentETAHistory
from app.models.shipment_event import ShipmentEvent
from app.models.shipment_stop import ShipmentStop
from app.schemas.shipment import (
    CustomerAddressCreateRequest,
    CustomerAddressResponse,
    CustomerCreateRequest,
    CustomerResponse,
    DelayStatusResponse,
    DeliveryConfirmRequest,
    DeliveryExceptionCreateRequest,
    ETAProposalCreateRequest,
    ShipmentAssignRequest,
    ShipmentCreateRequest,
    ShipmentResponse,
    ShipmentStatusUpdateRequest,
    ShipmentStopResponse,
    ShipmentSummaryResponse,
    ShipmentTrackingResponse,
)
from app.services.authorization_service import AuthorizationService
from app.services.delay_detection_service import evaluate_delivery_delay
from app.services.shipment_service import ShipmentDomainService

router = APIRouter(tags=["Customers, Shipments & Tracking"])


# --- Customers ---


@router.post("/customers", response_model=CustomerResponse, status_code=201)
async def create_customer(
    payload: CustomerCreateRequest,
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> CustomerResponse:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="customers.create"
    )
    return CustomerResponse.model_validate(
        await ShipmentDomainService(session).create_customer(
            organization_id=org_id, payload=payload, actor_user_id=principal.user_id
        )
    )


@router.get("/customers", response_model=list[CustomerResponse])
async def list_customers(
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> list[CustomerResponse]:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="customers.read"
    )
    rows = (
        (
            await session.execute(
                select(Customer)
                .where(Customer.organization_id == org_id, Customer.deleted_at.is_(None))
                .limit(limit)
                .offset(offset)
            )
        )
        .scalars()
        .all()
    )
    return [CustomerResponse.model_validate(r) for r in rows]


@router.post(
    "/customers/{customer_id}/addresses",
    response_model=CustomerAddressResponse,
    status_code=201,
)
async def add_customer_address(
    customer_id: uuid.UUID,
    payload: CustomerAddressCreateRequest,
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> CustomerAddressResponse:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="customers.update"
    )
    return CustomerAddressResponse.model_validate(
        await ShipmentDomainService(session).add_customer_address(
            organization_id=org_id, customer_id=customer_id, payload=payload
        )
    )


@router.get("/customers/{customer_id}/addresses", response_model=list[CustomerAddressResponse])
async def list_customer_addresses(
    customer_id: uuid.UUID,
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> list[CustomerAddressResponse]:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="customers.read"
    )
    rows = (
        (
            await session.execute(
                select(CustomerAddress).where(
                    CustomerAddress.organization_id == org_id,
                    CustomerAddress.customer_id == customer_id,
                    CustomerAddress.deleted_at.is_(None),
                )
            )
        )
        .scalars()
        .all()
    )
    return [CustomerAddressResponse.model_validate(r) for r in rows]


# --- Static /shipments/summary MUST be registered before /shipments/{shipment_id} ---


@router.get("/shipments/summary", response_model=ShipmentSummaryResponse)
async def get_shipments_summary(
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> ShipmentSummaryResponse:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id,
        organization_id=org_id,
        permission_code="shipments.analytics.read",
    )
    return await ShipmentDomainService(session).get_summary(organization_id=org_id)


# --- Shipments CRUD & Lifecycle ---


@router.post("/shipments", response_model=ShipmentResponse, status_code=201)
async def create_shipment(
    payload: ShipmentCreateRequest,
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> ShipmentResponse:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="shipments.create"
    )
    return ShipmentResponse.model_validate(
        await ShipmentDomainService(session).create_shipment(
            organization_id=org_id, payload=payload, actor_user_id=principal.user_id
        )
    )


@router.get("/shipments", response_model=list[ShipmentResponse])
async def list_shipments(
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> list[ShipmentResponse]:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="shipments.read"
    )
    rows = (
        (
            await session.execute(
                select(Shipment)
                .where(Shipment.organization_id == org_id)
                .order_by(Shipment.created_at.desc())
                .limit(limit)
                .offset(offset)
            )
        )
        .scalars()
        .all()
    )
    return [ShipmentResponse.model_validate(r) for r in rows]


@router.get("/shipments/{shipment_id}", response_model=ShipmentResponse)
async def get_shipment(
    shipment_id: uuid.UUID,
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> ShipmentResponse:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="shipments.read"
    )
    return ShipmentResponse.model_validate(
        await ShipmentDomainService(session).get_shipment(
            organization_id=org_id, shipment_id=shipment_id
        )
    )


@router.patch("/shipments/{shipment_id}/status", response_model=ShipmentResponse)
async def patch_shipment_status(
    shipment_id: uuid.UUID,
    payload: ShipmentStatusUpdateRequest,
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> ShipmentResponse:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id,
        organization_id=org_id,
        permission_code="shipments.status.update",
    )
    return ShipmentResponse.model_validate(
        await ShipmentDomainService(session).transition_status(
            organization_id=org_id,
            shipment_id=shipment_id,
            target=payload.status,
            actor_user_id=principal.user_id,
            reason=payload.reason,
            location_description=payload.location_description,
            idempotency_key=payload.idempotency_key,
        )
    )


@router.post("/shipments/{shipment_id}/cancel", response_model=ShipmentResponse)
async def cancel_shipment(
    shipment_id: uuid.UUID,
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> ShipmentResponse:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="shipments.cancel"
    )
    return ShipmentResponse.model_validate(
        await ShipmentDomainService(session).transition_status(
            organization_id=org_id,
            shipment_id=shipment_id,
            target=ShipmentStatus.CANCELLED,
            actor_user_id=principal.user_id,
            reason="Cancelled by authorized operator.",
        )
    )


@router.post("/shipments/{shipment_id}/assign", status_code=201)
async def assign_shipment(
    shipment_id: uuid.UUID,
    payload: ShipmentAssignRequest,
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> dict:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="shipments.assign"
    )
    rec = await ShipmentDomainService(session).assign_shipment(
        organization_id=org_id,
        shipment_id=shipment_id,
        vehicle_assignment_id=payload.vehicle_assignment_id,
        actor_user_id=principal.user_id,
        reassignment_reason=payload.reassignment_reason,
    )
    return {"id": str(rec.id), "shipment_id": str(rec.shipment_id), "status": rec.assignment_status}


@router.get("/shipments/{shipment_id}/stops", response_model=list[ShipmentStopResponse])
async def list_stops(
    shipment_id: uuid.UUID,
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> list[ShipmentStopResponse]:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="shipments.read"
    )
    rows = (
        (
            await session.execute(
                select(ShipmentStop)
                .where(
                    ShipmentStop.organization_id == org_id,
                    ShipmentStop.shipment_id == shipment_id,
                )
                .order_by(ShipmentStop.stop_sequence)
            )
        )
        .scalars()
        .all()
    )
    return [ShipmentStopResponse.model_validate(r) for r in rows]


# --- Tracking, ETA, Exceptions & Delivery Confirmation ---


@router.get("/shipments/{shipment_id}/tracking", response_model=ShipmentTrackingResponse)
async def get_tracking(
    shipment_id: uuid.UUID,
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> ShipmentTrackingResponse:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="tracking.read"
    )
    svc = ShipmentDomainService(session)
    ship = await svc.get_shipment(organization_id=org_id, shipment_id=shipment_id)
    delay = evaluate_delivery_delay(
        shipment_status=ship.shipment_status,
        promised_delivery_at=ship.promised_delivery_at,
        current_eta=ship.current_eta,
        actual_delivery_at=ship.actual_delivery_at,
    )
    stops = (
        (
            await session.execute(
                select(ShipmentStop)
                .where(ShipmentStop.shipment_id == shipment_id)
                .order_by(ShipmentStop.stop_sequence)
            )
        )
        .scalars()
        .all()
    )
    events = (
        (
            await session.execute(
                select(ShipmentEvent)
                .where(ShipmentEvent.shipment_id == shipment_id)
                .order_by(ShipmentEvent.occurred_at.desc())
            )
        )
        .scalars()
        .all()
    )
    excs = (
        (
            await session.execute(
                select(DeliveryException).where(
                    DeliveryException.shipment_id == shipment_id,
                    DeliveryException.exception_status.in_(["OPEN", "ACKNOWLEDGED", "IN_PROGRESS"]),
                )
            )
        )
        .scalars()
        .all()
    )
    latest_loc = await svc.get_latest_vehicle_location_for_shipment(
        organization_id=org_id, shipment_id=shipment_id
    )
    return ShipmentTrackingResponse(
        shipment_number=ship.shipment_number,
        shipment_status=ship.shipment_status,
        original_eta=ship.original_eta,
        current_eta=ship.current_eta,
        delay_status=DelayStatusResponse(
            risk_status=delay.risk_status,
            delay_minutes=delay.delay_minutes,
            promised_delivery_at=ship.promised_delivery_at,
            current_eta=ship.current_eta,
            actual_delivery_at=ship.actual_delivery_at,
            reason=delay.reason,
        ),
        latest_location=latest_loc,
        active_exceptions=[
            {"id": str(e.id), "type": e.exception_type, "severity": e.severity} for e in excs
        ],
        stops=[ShipmentStopResponse.model_validate(s) for s in stops],
        timeline=[
            {
                "event_type": ev.event_type,
                "description": ev.event_description,
                "source": ev.event_source,
                "occurred_at": ev.occurred_at.isoformat(),
            }
            for ev in events
        ],
    )


@router.get("/shipments/{shipment_id}/delay-status", response_model=DelayStatusResponse)
async def get_delay_status(
    shipment_id: uuid.UUID,
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> DelayStatusResponse:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="eta.read"
    )
    ship = await ShipmentDomainService(session).get_shipment(
        organization_id=org_id, shipment_id=shipment_id
    )
    delay = evaluate_delivery_delay(
        shipment_status=ship.shipment_status,
        promised_delivery_at=ship.promised_delivery_at,
        current_eta=ship.current_eta,
        actual_delivery_at=ship.actual_delivery_at,
    )
    return DelayStatusResponse(
        risk_status=delay.risk_status,
        delay_minutes=delay.delay_minutes,
        promised_delivery_at=ship.promised_delivery_at,
        current_eta=ship.current_eta,
        actual_delivery_at=ship.actual_delivery_at,
        reason=delay.reason,
    )


@router.post("/shipments/{shipment_id}/eta-proposals", status_code=201)
async def propose_eta(
    shipment_id: uuid.UUID,
    payload: ETAProposalCreateRequest,
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> dict:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="eta.propose"
    )
    rec = await ShipmentDomainService(session).propose_eta(
        organization_id=org_id,
        shipment_id=shipment_id,
        payload=payload,
        actor_user_id=principal.user_id,
    )
    return {
        "id": str(rec.id),
        "confirmation_status": rec.confirmation_status,
        "delay_minutes": rec.delay_minutes,
    }


@router.post("/shipments/{shipment_id}/eta-proposals/{proposal_id}/confirm")
async def confirm_eta(
    shipment_id: uuid.UUID,
    proposal_id: uuid.UUID,
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> dict:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="eta.confirm"
    )
    rec = await ShipmentDomainService(session).confirm_eta_proposal(
        organization_id=org_id,
        shipment_id=shipment_id,
        proposal_id=proposal_id,
        actor_user_id=principal.user_id,
    )
    return {
        "id": str(rec.id),
        "confirmation_status": rec.confirmation_status,
        "revised_eta": rec.revised_eta.isoformat() if rec.revised_eta else None,
        "delay_minutes": rec.delay_minutes,
    }


@router.get("/shipments/{shipment_id}/eta-history")
async def list_eta_history(
    shipment_id: uuid.UUID,
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> list[dict]:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="eta.read"
    )
    rows = (
        (
            await session.execute(
                select(ShipmentETAHistory)
                .where(
                    ShipmentETAHistory.organization_id == org_id,
                    ShipmentETAHistory.shipment_id == shipment_id,
                )
                .order_by(ShipmentETAHistory.created_at.desc())
            )
        )
        .scalars()
        .all()
    )
    return [
        {
            "id": str(r.id),
            "proposed_eta": r.proposed_eta.isoformat(),
            "status": r.confirmation_status,
            "delay_minutes": r.delay_minutes,
        }
        for r in rows
    ]


@router.post("/shipments/{shipment_id}/exceptions", status_code=201)
async def create_exception(
    shipment_id: uuid.UUID,
    payload: DeliveryExceptionCreateRequest,
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> dict:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="exceptions.create"
    )
    rec = await ShipmentDomainService(session).create_exception(
        organization_id=org_id,
        shipment_id=shipment_id,
        payload=payload,
        actor_user_id=principal.user_id,
    )
    return {"id": str(rec.id), "exception_status": rec.exception_status}


@router.post("/shipments/{shipment_id}/confirm-delivery", status_code=201)
async def confirm_delivery(
    shipment_id: uuid.UUID,
    payload: DeliveryConfirmRequest,
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> Response:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="delivery.confirm"
    )
    await ShipmentDomainService(session).confirm_delivery(
        organization_id=org_id,
        shipment_id=shipment_id,
        payload=payload,
        actor_user_id=principal.user_id,
    )
    return Response(status_code=status.HTTP_201_CREATED)
