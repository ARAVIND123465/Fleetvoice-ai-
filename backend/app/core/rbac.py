"""Default RBAC permission catalog, role matrix & idempotent seeding helpers."""

import uuid

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.permission import Permission
from app.models.platform_admin import PlatformPermission
from app.models.role import Role
from app.models.role_permission import RolePermission

# Complete FleetVoice AI permission catalog (Section 9)
PERMISSION_CATALOG: tuple[tuple[str, str, str, str], ...] = (
    ("dashboard.read", "Read Dashboard", "dashboard", "read"),
    ("organization.read", "Read Organization", "organization", "read"),
    ("organization.update", "Update Organization", "organization", "update"),
    ("organization.archive", "Archive Organization", "organization", "archive"),
    ("organization.settings.manage", "Manage Organization Settings", "organization", "settings"),
    ("members.read", "Read Members", "members", "read"),
    ("members.invite", "Invite Members", "members", "invite"),
    ("members.update", "Update Members", "members", "update"),
    ("members.remove", "Remove Members", "members", "remove"),
    ("members.roles.assign", "Assign Member Roles", "members", "roles_assign"),
    ("roles.read", "Read Roles", "roles", "read"),
    ("roles.create", "Create Roles", "roles", "create"),
    ("roles.update", "Update Roles", "roles", "update"),
    ("roles.delete", "Delete Roles", "roles", "delete"),
    ("permissions.read", "Read Permissions", "permissions", "read"),
    ("agents.read", "Read Voice Agents", "agents", "read"),
    ("agents.create", "Create Voice Agents", "agents", "create"),
    ("agents.update", "Update Voice Agents", "agents", "update"),
    ("agents.delete", "Delete Voice Agents", "agents", "delete"),
    ("agents.test", "Test Voice Agents", "agents", "test"),
    ("agents.publish", "Publish Voice Agents", "agents", "publish"),
    ("calls.read", "Read Calls", "calls", "read"),
    ("calls.initiate", "Initiate Calls", "calls", "initiate"),
    ("calls.end", "End Calls", "calls", "end"),
    ("calls.transcripts.read", "Read Transcripts", "calls", "transcripts_read"),
    ("calls.recordings.read", "Read Recordings", "calls", "recordings_read"),
    ("calls.metrics.read", "Read Call Metrics", "calls", "metrics_read"),
    ("calls.events.read", "Read Call Events", "calls", "events_read"),
    ("calls.summaries.read", "Read Call Summaries", "calls", "summaries_read"),
    ("calls.summaries.regenerate", "Regenerate Call Summaries", "calls", "summaries_regenerate"),
    ("calls.outcomes.read", "Read Call Outcomes", "calls", "outcomes_read"),
    ("calls.outcomes.update", "Update Call Outcomes", "calls", "outcomes_update"),
    ("conversations.read", "Read Conversations", "conversations", "read"),
    ("conversations.messages.read", "Read Conversation Messages", "conversations", "messages_read"),
    ("conversations.retention.manage", "Manage Conversation Retention", "conversations", "retention"),
    ("analytics.calls.read", "Read Call Analytics", "analytics", "calls_read"),
    ("analytics.calls.export", "Export Call Analytics", "analytics", "calls_export"),
    ("drivers.read", "Read Drivers", "drivers", "read"),
    ("drivers.create", "Create Drivers", "drivers", "create"),
    ("drivers.update", "Update Drivers", "drivers", "update"),
    ("drivers.delete", "Delete Drivers", "drivers", "delete"),
    ("drivers.contact.read", "Read Driver Contacts", "drivers", "contact_read"),
    ("vehicles.read", "Read Vehicles", "vehicles", "read"),
    ("vehicles.create", "Create Vehicles", "vehicles", "create"),
    ("vehicles.update", "Update Vehicles", "vehicles", "update"),
    ("vehicles.delete", "Delete Vehicles", "vehicles", "delete"),
    ("assignments.read", "Read Assignments", "assignments", "read"),
    ("assignments.create", "Create Assignments", "assignments", "create"),
    ("assignments.update", "Update Assignments", "assignments", "update"),
    ("assignments.cancel", "Cancel Assignments", "assignments", "cancel"),
    ("depots.read", "Read Depots", "depots", "read"),
    ("depots.manage", "Manage Depots", "depots", "manage"),
    ("warehouses.read", "Read Warehouses", "warehouses", "read"),
    ("warehouses.manage", "Manage Warehouses", "warehouses", "manage"),
    ("maintenance.read", "Read Maintenance", "maintenance", "read"),
    ("maintenance.manage", "Manage Maintenance", "maintenance", "manage"),
    ("fleet.locations.read", "Read Vehicle Locations", "fleet", "locations_read"),
    ("fleet.locations.write", "Write Vehicle Locations", "fleet", "locations_write"),
    ("fleet.locations.history.read", "Read Location History", "fleet", "locations_history_read"),
    ("fleet.summary.read", "Read Fleet Summary", "fleet", "summary_read"),
    ("shipments.read", "Read Shipments", "shipments", "read"),
    ("shipments.create", "Create Shipments", "shipments", "create"),
    ("shipments.update", "Update Shipments", "shipments", "update"),
    ("shipments.cancel", "Cancel Shipments", "shipments", "cancel"),
    ("shipments.assign", "Assign Shipments", "shipments", "assign"),
    ("shipments.reassign", "Reassign Shipments", "shipments", "reassign"),
    ("shipments.status.update", "Update Shipment Status", "shipments", "status_update"),
    ("shipments.analytics.read", "Read Shipment Analytics", "shipments", "analytics_read"),
    ("customers.read", "Read Customers", "customers", "read"),
    ("customers.create", "Create Customers", "customers", "create"),
    ("customers.update", "Update Customers", "customers", "update"),
    ("customers.archive", "Archive Customers", "customers", "archive"),
    ("customers.contact.read", "Read Customer Contacts", "customers", "contact_read"),
    ("tracking.read", "Read Shipment Tracking", "tracking", "read"),
    ("tracking.location.read", "Read Tracking Locations", "tracking", "location_read"),
    ("eta.read", "Read ETA", "eta", "read"),
    ("eta.propose", "Propose ETA", "eta", "propose"),
    ("eta.confirm", "Confirm ETA", "eta", "confirm"),
    ("delivery.confirm", "Confirm Delivery", "delivery", "confirm"),
    ("exceptions.read", "Read Delivery Exceptions", "exceptions", "read"),
    ("exceptions.create", "Create Delivery Exceptions", "exceptions", "create"),
    ("exceptions.update", "Update Delivery Exceptions", "exceptions", "update"),
    ("exceptions.resolve", "Resolve Delivery Exceptions", "exceptions", "resolve"),
    ("incidents.read", "Read Incidents", "incidents", "read"),
    ("incidents.create", "Create Incidents", "incidents", "create"),
    ("incidents.update", "Update Incidents", "incidents", "update"),
    ("incidents.assign", "Assign Incidents", "incidents", "assign"),
    ("incidents.resolve", "Resolve Incidents", "incidents", "resolve"),
    ("workflows.read", "Read Workflows", "workflows", "read"),
    ("workflows.create", "Create Workflows", "workflows", "create"),
    ("workflows.update", "Update Workflows", "workflows", "update"),
    ("workflows.execute", "Execute Workflows", "workflows", "execute"),
    ("workflows.delete", "Delete Workflows", "workflows", "delete"),
    ("approvals.read", "Read Approvals", "approvals", "read"),
    ("approvals.approve", "Approve Requests", "approvals", "approve"),
    ("approvals.reject", "Reject Requests", "approvals", "reject"),
    ("knowledge.read", "Read Knowledge Base", "knowledge", "read"),
    ("knowledge.create", "Create Knowledge Docs", "knowledge", "create"),
    ("knowledge.update", "Update Knowledge Docs", "knowledge", "update"),
    ("knowledge.delete", "Delete Knowledge Docs", "knowledge", "delete"),
    ("integrations.read", "Read Integrations", "integrations", "read"),
    ("integrations.manage", "Manage Integrations", "integrations", "manage"),
    ("analytics.read", "Read Analytics", "analytics", "read"),
    ("analytics.export", "Export Analytics", "analytics", "export"),
    ("billing.read", "Read Billing", "billing", "read"),
    ("billing.manage", "Manage Billing", "billing", "manage"),
    ("audit.read", "Read Audit Logs", "audit", "read"),
    ("audit.export", "Export Audit Logs", "audit", "export"),
)

ALL_PERMISSION_CODES: frozenset[str] = frozenset(item[0] for item in PERMISSION_CATALOG)

PLATFORM_PERMISSION_CATALOG: tuple[tuple[str, str], ...] = (
    ("platform.organizations.read", "View organization metadata"),
    ("platform.organizations.suspend", "Suspend or reactivate organizations"),
    ("platform.subscriptions.manage", "Manage tenant subscriptions"),
    ("platform.monitoring.read", "View platform health and provider usage"),
    ("platform.settings.manage", "Manage global platform settings"),
    ("platform.audit.read", "View platform administrative audit logs"),
)

DEFAULT_ORG_ROLES: dict[str, tuple[str, str, frozenset[str]]] = {
    "organization-owner": (
        "Organization Owner",
        "Full organization governance, team, settings, billing, and archival.",
        ALL_PERMISSION_CODES,
    ),
    "company-admin": (
        "Company Admin",
        "Team, voice agents, fleet, shipments, workflows, and operational settings.",
        frozenset(
            code
            for code in ALL_PERMISSION_CODES
            if code not in {"organization.archive", "billing.manage"}
        ),
    ),
    "fleet-manager": (
        "Fleet Manager",
        "Drivers, vehicles, shipments, incidents, authorized agents, and analytics.",
        frozenset(
            {
                "dashboard.read",
                "organization.read",
                "drivers.read",
                "drivers.create",
                "drivers.update",
                "drivers.delete",
                "drivers.contact.read",
                "vehicles.read",
                "vehicles.create",
                "vehicles.update",
                "vehicles.delete",
                "assignments.read",
                "assignments.create",
                "assignments.update",
                "assignments.cancel",
                "depots.read",
                "depots.manage",
                "warehouses.read",
                "warehouses.manage",
                "maintenance.read",
                "maintenance.manage",
                "fleet.locations.read",
                "fleet.locations.write",
                "fleet.locations.history.read",
                "fleet.summary.read",
                "shipments.read",
                "shipments.create",
                "shipments.update",
                "shipments.cancel",
                "shipments.assign",
                "shipments.reassign",
                "shipments.status.update",
                "shipments.analytics.read",
                "customers.read",
                "tracking.read",
                "eta.read",
                "eta.propose",
                "exceptions.read",
                "exceptions.create",
                "incidents.read",
                "incidents.create",
                "incidents.update",
                "incidents.assign",
                "incidents.resolve",
                "agents.read",
                "agents.test",
                "calls.read",
                "calls.events.read",
                "calls.metrics.read",
                "calls.outcomes.read",
                "conversations.read",
                "analytics.read",
                "analytics.calls.read",
            }
        ),
    ),
    "dispatcher": (
        "Dispatcher",
        "Shipment operations, call initiation, status updates, and incident creation.",
        frozenset(
            {
                "dashboard.read",
                "drivers.read",
                "vehicles.read",
                "shipments.read",
                "shipments.update",
                "calls.read",
                "calls.initiate",
                "calls.end",
                "incidents.read",
                "incidents.create",
                "incidents.update",
                "approvals.read",
                "approvals.approve",
                "approvals.reject",
            }
        ),
    ),
    "operations-executive": (
        "Operations Executive",
        "Assigned operational activities, incident updates, and workflows.",
        frozenset(
            {
                "dashboard.read",
                "shipments.read",
                "shipments.update",
                "incidents.read",
                "incidents.update",
                "workflows.read",
                "workflows.execute",
                "approvals.read",
            }
        ),
    ),
    "analyst": (
        "Analyst",
        "Analytics, operational reports, and approved exports.",
        frozenset(
            {
                "dashboard.read",
                "analytics.read",
                "analytics.export",
                "shipments.read",
                "incidents.read",
            }
        ),
    ),
    "viewer": (
        "Viewer",
        "Read-only access to explicitly authorized dashboards and operations.",
        frozenset({"dashboard.read", "shipments.read", "incidents.read"}),
    ),
}


async def seed_permission_catalog(session: AsyncSession) -> dict[str, Permission]:
    """Idempotently populate global permissions and platform permissions."""
    existing = {p.code: p for p in (await session.execute(select(Permission))).scalars().all()}
    for code, name, module, action in PERMISSION_CATALOG:
        if code not in existing:
            perm = Permission(code=code, name=name, module=module, action=action)
            session.add(perm)
            existing[code] = perm

    existing_platform = {
        p.code for p in (await session.execute(select(PlatformPermission))).scalars().all()
    }
    for code, desc in PLATFORM_PERMISSION_CATALOG:
        if code not in existing_platform:
            session.add(PlatformPermission(code=code, description=desc))

    await session.flush()
    return existing


async def seed_default_org_roles(
    session: AsyncSession,
    organization_id: uuid.UUID,
) -> dict[str, Role]:
    """Idempotently create the 7 protected system roles & permission links for an org."""
    perms = await seed_permission_catalog(session)
    existing_roles = {
        r.slug: r
        for r in (
            await session.execute(select(Role).where(Role.organization_id == organization_id))
        )
        .scalars()
        .all()
    }

    for slug, (name, desc, codes) in DEFAULT_ORG_ROLES.items():
        role = existing_roles.get(slug)
        if role is None:
            role = Role(
                organization_id=organization_id,
                name=name,
                slug=slug,
                description=desc,
                is_system_role=True,
                is_active=True,
            )
            session.add(role)
            await session.flush()
            existing_roles[slug] = role

        existing_links = set(
            (
                await session.execute(
                    select(RolePermission.permission_id).where(RolePermission.role_id == role.id)
                )
            )
            .scalars()
            .all()
        )
        for code in codes:
            perm = perms[code]
            if perm.id not in existing_links:
                session.add(RolePermission(role_id=role.id, permission_id=perm.id))

    await session.flush()
    return existing_roles
