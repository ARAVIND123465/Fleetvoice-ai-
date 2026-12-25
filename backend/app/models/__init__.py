"""ORM models package exporting all declared models onto Base.metadata for Alembic."""

from app.models.agent_escalation import AgentEscalation
from app.models.agent_language import AgentLanguage
from app.models.agent_template import AgentTemplate
from app.models.agent_tool import AgentTool
from app.models.agent_version import AgentVersion, AgentVersionStatus
from app.models.call_analytics import CallMetric, CallOutcome, ConversationSummary
from app.models.conversation import (
    CallSession,
    CallStatus,
    Conversation,
    ConversationParticipant,
    ExecutionMode,
)
from app.models.conversation_message import CallEvent, ConversationMessage, Transcript
from app.models.customer import (
    ContactChannel,
    Customer,
    CustomerAddress,
    CustomerStatus,
    CustomerType,
)
from app.models.delivery_confirmation import DeliveryConfirmation
from app.models.delivery_exception import DeliveryException
from app.models.depot import Depot
from app.models.driver import (
    Driver,
    DriverAdminStatus,
    DriverAvailabilityStatus,
    EmploymentType,
)
from app.models.driver_status_history import DriverStatusHistory
from app.models.membership_role import MembershipRole
from app.models.organization import OnboardingStatus, Organization, OrganizationStatus
from app.models.organization_invitation import InvitationStatus, OrganizationInvitation
from app.models.organization_membership import MembershipStatus, OrganizationMembership
from app.models.organization_settings import OrganizationSettings
from app.models.permission import Permission
from app.models.platform_admin import (
    PlatformAdmin,
    PlatformAdminRole,
    PlatformPermission,
    PlatformRole,
    PlatformRolePermission,
)
from app.models.role import Role
from app.models.role_permission import RolePermission
from app.models.shipment import (
    Shipment,
    ShipmentNumberCounter,
    ShipmentPriority,
    ShipmentStatus,
    ShipmentType,
)
from app.models.shipment_assignment import ShipmentAssignment
from app.models.shipment_eta import ShipmentETAHistory
from app.models.shipment_event import ShipmentEvent
from app.models.shipment_stop import ShipmentStop, StopStatus, StopType
from app.models.user import User, UserStatus
from app.models.vehicle import (
    FuelType,
    OwnershipType,
    Vehicle,
    VehicleOperationalStatus,
    VehicleType,
)
from app.models.vehicle_assignment import AssignmentStatus, VehicleAssignment
from app.models.vehicle_location import LocationSource, VehicleLocationEvent
from app.models.vehicle_maintenance import (
    MaintenanceStatus,
    MaintenanceType,
    VehicleMaintenanceRecord,
)
from app.models.voice_agent import AgentCategory, AgentStatus, VoiceAgent
from app.models.voice_configuration import VoiceConfiguration
from app.models.warehouse import Warehouse, WarehouseType

__all__ = [
    "AgentCategory",
    "AgentEscalation",
    "AgentLanguage",
    "AgentStatus",
    "AgentTemplate",
    "AgentTool",
    "AgentVersion",
    "AgentVersionStatus",
    "AssignmentStatus",
    "CallEvent",
    "CallMetric",
    "CallOutcome",
    "CallSession",
    "CallStatus",
    "ContactChannel",
    "Conversation",
    "ConversationMessage",
    "ConversationParticipant",
    "ConversationSummary",
    "Customer",
    "CustomerAddress",
    "CustomerStatus",
    "CustomerType",
    "DeliveryConfirmation",
    "DeliveryException",
    "Depot",
    "Driver",
    "DriverAdminStatus",
    "DriverAvailabilityStatus",
    "DriverStatusHistory",
    "EmploymentType",
    "ExecutionMode",
    "FuelType",
    "InvitationStatus",
    "LocationSource",
    "MaintenanceStatus",
    "MaintenanceType",
    "MembershipRole",
    "MembershipStatus",
    "OnboardingStatus",
    "Organization",
    "OrganizationInvitation",
    "OrganizationMembership",
    "OrganizationSettings",
    "OrganizationStatus",
    "OwnershipType",
    "Permission",
    "PlatformAdmin",
    "PlatformAdminRole",
    "PlatformPermission",
    "PlatformRole",
    "PlatformRolePermission",
    "Role",
    "RolePermission",
    "Shipment",
    "ShipmentAssignment",
    "ShipmentETAHistory",
    "ShipmentEvent",
    "ShipmentNumberCounter",
    "ShipmentPriority",
    "ShipmentStatus",
    "ShipmentStop",
    "ShipmentType",
    "StopStatus",
    "StopType",
    "Transcript",
    "User",
    "UserStatus",
    "Vehicle",
    "VehicleAssignment",
    "VehicleLocationEvent",
    "VehicleMaintenanceRecord",
    "VehicleOperationalStatus",
    "VehicleType",
    "VoiceAgent",
    "VoiceConfiguration",
    "Warehouse",
    "WarehouseType",
]
