"""Pydantic V2 schemas for Customers, Shipments, Stops, ETA, Exceptions & Tracking."""

import uuid
from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.models.customer import ContactChannel, CustomerStatus, CustomerType
from app.models.shipment import ShipmentPriority, ShipmentStatus, ShipmentType
from app.models.shipment_stop import StopStatus, StopType

LANG_CODE = Literal["en-IN", "ta-IN", "hi-IN", "kn-IN"]
DeliveryRisk = Literal[
    "ON_TIME",
    "AT_RISK",
    "DELAYED",
    "OVERDUE",
    "DELIVERED_ON_TIME",
    "DELIVERED_LATE",
    "UNKNOWN",
]


class CustomerCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    customer_code: str = Field(..., min_length=2, max_length=40)
    customer_type: CustomerType = CustomerType.BUSINESS
    customer_name: str = Field(..., min_length=2, max_length=180)
    company_name: str | None = Field(default=None, max_length=200)
    email: EmailStr | None = None
    phone_number: str | None = Field(default=None, max_length=32)
    alternate_phone_number: str | None = Field(default=None, max_length=32)
    preferred_language: LANG_CODE = "en-IN"
    preferred_contact_channel: ContactChannel = ContactChannel.VOICE
    contact_restrictions: str | None = Field(default=None, max_length=300)


class CustomerUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    customer_name: str | None = Field(default=None, min_length=2, max_length=180)
    company_name: str | None = Field(default=None, max_length=200)
    preferred_language: LANG_CODE | None = None
    preferred_contact_channel: ContactChannel | None = None
    contact_restrictions: str | None = Field(default=None, max_length=300)
    status: CustomerStatus | None = None


class CustomerResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    organization_id: uuid.UUID
    customer_code: str
    customer_type: str
    customer_name: str
    company_name: str | None = None
    email: str | None = None
    phone_number: str | None = None
    preferred_language: str
    preferred_contact_channel: str
    status: str
    created_at: datetime


class CustomerAddressCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    address_type: Literal["PICKUP", "DELIVERY", "BILLING", "OTHER"] = "DELIVERY"
    address_label: str | None = Field(default=None, max_length=120)
    address_line_1: str = Field(..., min_length=2, max_length=200)
    address_line_2: str | None = Field(default=None, max_length=200)
    city: str = Field(..., min_length=2, max_length=100)
    district: str | None = Field(default=None, max_length=100)
    state: str | None = Field(default=None, max_length=100)
    country_code: str = Field(default="IN", min_length=2, max_length=2)
    postal_code: str | None = Field(default=None, max_length=20)
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)
    delivery_instructions: str | None = Field(default=None, max_length=400)
    is_default: bool = False


class CustomerAddressResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    organization_id: uuid.UUID
    customer_id: uuid.UUID
    address_type: str
    address_label: str | None = None
    address_line_1: str
    city: str
    state: str | None = None
    country_code: str
    postal_code: str | None = None
    is_default: bool


class ShipmentStopCreatePayload(BaseModel):
    model_config = ConfigDict(extra="forbid")

    stop_sequence: int = Field(..., ge=1)
    stop_type: StopType
    city: str = Field(..., min_length=2, max_length=100)
    state: str | None = Field(default=None, max_length=100)
    depot_id: uuid.UUID | None = None
    warehouse_id: uuid.UUID | None = None
    address_snapshot: str | None = Field(default=None, max_length=400)
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)
    planned_arrival_at: datetime | None = None
    planned_departure_at: datetime | None = None
    instructions: str | None = Field(default=None, max_length=400)


class ShipmentStopResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    shipment_id: uuid.UUID
    stop_sequence: int
    stop_type: StopType
    city: str
    state: str | None = None
    address_snapshot: str | None = None
    stop_status: StopStatus
    planned_arrival_at: datetime | None = None
    actual_arrival_at: datetime | None = None


class ShipmentCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    customer_id: uuid.UUID
    shipment_number: str | None = Field(default=None, min_length=3, max_length=64)
    external_reference: str | None = Field(default=None, max_length=100)
    shipment_type: ShipmentType = ShipmentType.FULL_TRUCK_LOAD
    priority: ShipmentPriority = ShipmentPriority.NORMAL
    cargo_description: str | None = Field(default=None, max_length=400)
    package_count: int = Field(default=1, gt=0)
    total_weight_kg: float | None = Field(default=None, gt=0)
    total_volume_m3: float | None = Field(default=None, gt=0)
    scheduled_pickup_at: datetime | None = None
    promised_delivery_at: datetime | None = None
    special_instructions: str | None = Field(default=None, max_length=1000)
    stops: list[ShipmentStopCreatePayload] = Field(default_factory=list)


class ShipmentStatusUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    status: ShipmentStatus
    reason: str | None = Field(default=None, max_length=300)
    location_description: str | None = Field(default=None, max_length=200)
    idempotency_key: str | None = Field(default=None, max_length=120)


class ShipmentAssignRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    vehicle_assignment_id: uuid.UUID
    reassignment_reason: str | None = Field(default=None, max_length=300)


class ETAProposalCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    proposed_eta: datetime
    eta_source: str = Field(default="MANUAL_UPDATE", max_length=40)
    change_reason: str | None = Field(default=None, max_length=300)


class DeliveryExceptionCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    exception_type: str = Field(..., min_length=2, max_length=40)
    severity: Literal["LOW", "MEDIUM", "HIGH", "CRITICAL"] = "MEDIUM"
    description: str = Field(..., min_length=3, max_length=500)


class DeliveryConfirmRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    delivery_stop_id: uuid.UUID
    confirmation_method: Literal[
        "MANUAL", "AUTHORIZED_DRIVER", "AUTHORIZED_DISPATCHER", "EXTERNAL_INTEGRATION"
    ] = "MANUAL"
    recipient_reference: str | None = Field(default=None, max_length=120)
    proof_reference: str | None = Field(default=None, max_length=200)
    delivery_notes: str | None = Field(default=None, max_length=400)


class ShipmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    organization_id: uuid.UUID
    shipment_number: str
    customer_id: uuid.UUID
    shipment_type: str
    shipment_status: ShipmentStatus
    priority: str
    cargo_description: str | None = None
    package_count: int
    total_weight_kg: float | None = None
    scheduled_pickup_at: datetime | None = None
    actual_pickup_at: datetime | None = None
    promised_delivery_at: datetime | None = None
    original_eta: datetime | None = None
    current_eta: datetime | None = None
    actual_delivery_at: datetime | None = None
    revision: int
    created_at: datetime


class DelayStatusResponse(BaseModel):
    risk_status: DeliveryRisk
    delay_minutes: int | None
    promised_delivery_at: datetime | None
    current_eta: datetime | None
    actual_delivery_at: datetime | None
    reason: str


class ShipmentSummaryResponse(BaseModel):
    total_shipments: int
    created_shipments: int
    assigned_shipments: int
    in_transit_shipments: int
    at_risk_shipments: int
    delayed_shipments: int
    overdue_shipments: int
    out_for_delivery_shipments: int
    delivered_shipments: int
    failed_deliveries: int
    cancelled_shipments: int
    returned_shipments: int
    on_time_delivery_percentage: float | None
    average_confirmed_delay_minutes: float | None
    open_delivery_exceptions: int


class ShipmentTrackingResponse(BaseModel):
    shipment_number: str
    shipment_status: str
    original_eta: datetime | None = None
    current_eta: datetime | None = None
    delay_status: DelayStatusResponse
    latest_location: dict[str, Any] | None = None
    active_exceptions: list[dict[str, Any]] = Field(default_factory=list)
    stops: list[ShipmentStopResponse] = Field(default_factory=list)
    timeline: list[dict[str, Any]] = Field(default_factory=list)
