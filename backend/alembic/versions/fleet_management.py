"""Create depots, warehouses, drivers, vehicles, assignments, maintenance & locations.

Revision ID: 20261224_fleet_mgmt
Revises: 20261223_voice_agents
Create Date: 2026-12-24
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "20261224_fleet_mgmt"
down_revision: str | None = "20261223_voice_agents"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "depots",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("organization_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("depot_code", sa.String(length=40), nullable=False),
        sa.Column("name", sa.String(length=160), nullable=False),
        sa.Column("address", sa.String(length=300), nullable=True),
        sa.Column("city", sa.String(length=100), nullable=True),
        sa.Column("state", sa.String(length=100), nullable=True),
        sa.Column("country_code", sa.String(length=2), nullable=False, server_default="IN"),
        sa.Column("postal_code", sa.String(length=20), nullable=True),
        sa.Column("latitude", sa.Float(), nullable=True),
        sa.Column("longitude", sa.Float(), nullable=True),
        sa.Column("contact_name", sa.String(length=120), nullable=True),
        sa.Column("contact_phone", sa.String(length=32), nullable=True),
        sa.Column("contact_email", sa.String(length=254), nullable=True),
        sa.Column("timezone", sa.String(length=64), nullable=False, server_default="Asia/Kolkata"),
        sa.Column("operating_hours", sa.JSON(), nullable=True),
        sa.Column("status", sa.String(length=20), nullable=False, server_default="ACTIVE"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("deleted_at", sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint("id", name="pk_depots"),
        sa.ForeignKeyConstraint(["organization_id"], ["organizations.id"], ondelete="RESTRICT"),
        sa.UniqueConstraint("organization_id", "depot_code", name="uq_depots_org_code"),
        sa.UniqueConstraint("organization_id", "id", name="uq_depots_org_id"),
    )

    op.create_table(
        "warehouses",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("organization_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("warehouse_code", sa.String(length=40), nullable=False),
        sa.Column("name", sa.String(length=160), nullable=False),
        sa.Column("warehouse_type", sa.String(length=40), nullable=False),
        sa.Column("associated_depot_id", sa.Uuid(as_uuid=True), nullable=True),
        sa.Column("address", sa.String(length=300), nullable=True),
        sa.Column("city", sa.String(length=100), nullable=True),
        sa.Column("state", sa.String(length=100), nullable=True),
        sa.Column("country_code", sa.String(length=2), nullable=False, server_default="IN"),
        sa.Column("postal_code", sa.String(length=20), nullable=True),
        sa.Column("latitude", sa.Float(), nullable=True),
        sa.Column("longitude", sa.Float(), nullable=True),
        sa.Column("contact_name", sa.String(length=120), nullable=True),
        sa.Column("contact_phone", sa.String(length=32), nullable=True),
        sa.Column("contact_email", sa.String(length=254), nullable=True),
        sa.Column("total_docks", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("operating_hours", sa.JSON(), nullable=True),
        sa.Column("timezone", sa.String(length=64), nullable=False, server_default="Asia/Kolkata"),
        sa.Column("status", sa.String(length=20), nullable=False, server_default="ACTIVE"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("deleted_at", sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint("id", name="pk_warehouses"),
        sa.ForeignKeyConstraint(["organization_id"], ["organizations.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(
            ["organization_id", "associated_depot_id"],
            ["depots.organization_id", "depots.id"],
            name="fk_warehouses_org_depot",
            ondelete="SET NULL",
        ),
        sa.UniqueConstraint("organization_id", "warehouse_code", name="uq_warehouses_org_code"),
        sa.UniqueConstraint("organization_id", "id", name="uq_warehouses_org_id"),
    )

    op.create_table(
        "drivers",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("organization_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("driver_code", sa.String(length=40), nullable=False),
        sa.Column("first_name", sa.String(length=100), nullable=False),
        sa.Column("last_name", sa.String(length=100), nullable=True),
        sa.Column("display_name", sa.String(length=180), nullable=False),
        sa.Column("phone_number", sa.String(length=32), nullable=True),
        sa.Column("alternate_phone_number", sa.String(length=32), nullable=True),
        sa.Column("email", sa.String(length=254), nullable=True),
        sa.Column(
            "preferred_language", sa.String(length=10), nullable=False, server_default="en-IN"
        ),
        sa.Column("secondary_language", sa.String(length=10), nullable=True),
        sa.Column("employment_type", sa.String(length=30), nullable=False),
        sa.Column("home_depot_id", sa.Uuid(as_uuid=True), nullable=True),
        sa.Column("administrative_status", sa.String(length=20), nullable=False),
        sa.Column("availability_status", sa.String(length=20), nullable=False),
        sa.Column("joining_date", sa.Date(), nullable=True),
        sa.Column("created_by", sa.Uuid(as_uuid=True), nullable=True),
        sa.Column("updated_by", sa.Uuid(as_uuid=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("archived_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("deleted_at", sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint("id", name="pk_drivers"),
        sa.ForeignKeyConstraint(["organization_id"], ["organizations.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(
            ["organization_id", "home_depot_id"],
            ["depots.organization_id", "depots.id"],
            name="fk_drivers_org_depot",
            ondelete="SET NULL",
        ),
        sa.UniqueConstraint("organization_id", "driver_code", name="uq_drivers_org_code"),
        sa.UniqueConstraint("organization_id", "id", name="uq_drivers_org_id"),
    )

    op.create_table(
        "driver_status_history",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("organization_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("driver_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("previous_status", sa.String(length=40), nullable=False),
        sa.Column("new_status", sa.String(length=40), nullable=False),
        sa.Column("reason", sa.String(length=300), nullable=True),
        sa.Column("changed_by", sa.Uuid(as_uuid=True), nullable=True),
        sa.Column("source", sa.String(length=30), nullable=False),
        sa.Column("changed_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id", name="pk_driver_status_history"),
        sa.ForeignKeyConstraint(["organization_id"], ["organizations.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(
            ["organization_id", "driver_id"],
            ["drivers.organization_id", "drivers.id"],
            name="fk_driver_history_org_driver",
            ondelete="CASCADE",
        ),
    )

    op.create_table(
        "vehicles",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("organization_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("vehicle_code", sa.String(length=40), nullable=False),
        sa.Column("registration_number", sa.String(length=40), nullable=False),
        sa.Column("normalized_registration_number", sa.String(length=32), nullable=False),
        sa.Column("vehicle_type", sa.String(length=40), nullable=False),
        sa.Column("manufacturer", sa.String(length=80), nullable=True),
        sa.Column("model_name", sa.String(length=80), nullable=True),
        sa.Column("manufacturing_year", sa.Integer(), nullable=True),
        sa.Column("fuel_type", sa.String(length=20), nullable=False),
        sa.Column("ownership_type", sa.String(length=20), nullable=False),
        sa.Column("capacity_kg", sa.Float(), nullable=True),
        sa.Column("capacity_volume_m3", sa.Float(), nullable=True),
        sa.Column("home_depot_id", sa.Uuid(as_uuid=True), nullable=True),
        sa.Column("operational_status", sa.String(length=30), nullable=False),
        sa.Column("odometer_km", sa.Float(), nullable=False, server_default="0"),
        sa.Column("last_service_date", sa.Date(), nullable=True),
        sa.Column("next_service_date", sa.Date(), nullable=True),
        sa.Column("created_by", sa.Uuid(as_uuid=True), nullable=True),
        sa.Column("updated_by", sa.Uuid(as_uuid=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("archived_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("deleted_at", sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint("id", name="pk_vehicles"),
        sa.ForeignKeyConstraint(["organization_id"], ["organizations.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(
            ["organization_id", "home_depot_id"],
            ["depots.organization_id", "depots.id"],
            name="fk_vehicles_org_depot",
            ondelete="SET NULL",
        ),
        sa.UniqueConstraint("organization_id", "vehicle_code", name="uq_vehicles_org_code"),
        sa.UniqueConstraint(
            "organization_id", "normalized_registration_number", name="uq_vehicles_org_reg"
        ),
        sa.UniqueConstraint("organization_id", "id", name="uq_vehicles_org_id"),
    )

    op.create_table(
        "vehicle_assignments",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("organization_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("driver_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("vehicle_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("assignment_status", sa.String(length=20), nullable=False),
        sa.Column("assigned_by", sa.Uuid(as_uuid=True), nullable=True),
        sa.Column("assigned_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("start_time", sa.DateTime(timezone=True), nullable=False),
        sa.Column("end_time", sa.DateTime(timezone=True), nullable=True),
        sa.Column("completed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("cancellation_reason", sa.String(length=300), nullable=True),
        sa.Column("notes", sa.String(length=400), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id", name="pk_vehicle_assignments"),
        sa.ForeignKeyConstraint(["organization_id"], ["organizations.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(
            ["organization_id", "driver_id"],
            ["drivers.organization_id", "drivers.id"],
            name="fk_assignments_org_driver",
            ondelete="RESTRICT",
        ),
        sa.ForeignKeyConstraint(
            ["organization_id", "vehicle_id"],
            ["vehicles.organization_id", "vehicles.id"],
            name="fk_assignments_org_vehicle",
            ondelete="RESTRICT",
        ),
    )

    op.create_table(
        "vehicle_maintenance_records",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("organization_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("vehicle_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("maintenance_type", sa.String(length=40), nullable=False),
        sa.Column("maintenance_status", sa.String(length=20), nullable=False),
        sa.Column("description", sa.String(length=400), nullable=True),
        sa.Column("scheduled_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("started_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("completed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("odometer_km", sa.Float(), nullable=True),
        sa.Column("service_provider", sa.String(length=160), nullable=True),
        sa.Column("next_service_date", sa.Date(), nullable=True),
        sa.Column("created_by", sa.Uuid(as_uuid=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id", name="pk_vehicle_maintenance_records"),
        sa.ForeignKeyConstraint(["organization_id"], ["organizations.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(
            ["organization_id", "vehicle_id"],
            ["vehicles.organization_id", "vehicles.id"],
            name="fk_maintenance_org_vehicle",
            ondelete="CASCADE",
        ),
    )

    op.create_table(
        "vehicle_location_events",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("organization_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("vehicle_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("latitude", sa.Float(), nullable=False),
        sa.Column("longitude", sa.Float(), nullable=False),
        sa.Column("accuracy_meters", sa.Float(), nullable=True),
        sa.Column("speed_kph", sa.Float(), nullable=True),
        sa.Column("heading", sa.Float(), nullable=True),
        sa.Column("recorded_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("received_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("location_source", sa.String(length=30), nullable=False),
        sa.Column("external_event_id", sa.String(length=120), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id", name="pk_vehicle_location_events"),
        sa.ForeignKeyConstraint(["organization_id"], ["organizations.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(
            ["organization_id", "vehicle_id"],
            ["vehicles.organization_id", "vehicles.id"],
            name="fk_location_events_org_vehicle",
            ondelete="CASCADE",
        ),
        sa.UniqueConstraint(
            "organization_id", "external_event_id", name="uq_location_events_org_ext_id"
        ),
        sa.CheckConstraint("latitude >= -90 AND latitude <= 90", name="ck_loc_valid_lat"),
        sa.CheckConstraint("longitude >= -180 AND longitude <= 180", name="ck_loc_valid_lon"),
    )
    op.create_index(
        "ix_location_events_org_vehicle_recorded",
        "vehicle_location_events",
        ["organization_id", "vehicle_id", "recorded_at"],
    )


def downgrade() -> None:
    op.drop_index("ix_location_events_org_vehicle_recorded", table_name="vehicle_location_events")
    op.drop_table("vehicle_location_events")
    op.drop_table("vehicle_maintenance_records")
    op.drop_table("vehicle_assignments")
    op.drop_table("vehicles")
    op.drop_table("driver_status_history")
    op.drop_table("drivers")
    op.drop_table("warehouses")
    op.drop_table("depots")
