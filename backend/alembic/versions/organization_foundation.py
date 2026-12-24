"""Create organizations and organization_settings with tenant RLS policy.

Revision ID: 20261223_org_foundation
Revises:
Create Date: 2026-12-23
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "20261223_org_foundation"
down_revision: str | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "organizations",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("name", sa.String(length=200), nullable=False),
        sa.Column("slug", sa.String(length=120), nullable=False),
        sa.Column("legal_name", sa.String(length=240), nullable=True),
        sa.Column("business_type", sa.String(length=80), nullable=True),
        sa.Column("business_email", sa.String(length=254), nullable=True),
        sa.Column("business_phone", sa.String(length=32), nullable=True),
        sa.Column("website", sa.String(length=255), nullable=True),
        sa.Column("logo_url", sa.String(length=500), nullable=True),
        sa.Column("address_line_1", sa.String(length=200), nullable=True),
        sa.Column("address_line_2", sa.String(length=200), nullable=True),
        sa.Column("city", sa.String(length=100), nullable=True),
        sa.Column("state", sa.String(length=100), nullable=True),
        sa.Column("country_code", sa.String(length=2), nullable=False, server_default="IN"),
        sa.Column("postal_code", sa.String(length=20), nullable=True),
        sa.Column("timezone", sa.String(length=64), nullable=False, server_default="Asia/Kolkata"),
        sa.Column("default_language", sa.String(length=10), nullable=False, server_default="en-IN"),
        sa.Column("status", sa.String(length=20), nullable=False, server_default="ACTIVE"),
        sa.Column(
            "onboarding_status",
            sa.String(length=20),
            nullable=False,
            server_default="NOT_STARTED",
        ),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("deleted_at", sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint("id", name="pk_organizations"),
        sa.UniqueConstraint("slug", name="uq_organizations_slug"),
        sa.CheckConstraint(
            "status IN ('ACTIVE', 'INACTIVE', 'SUSPENDED', 'ARCHIVED')",
            name="ck_organizations_valid_status",
        ),
        sa.CheckConstraint(
            "onboarding_status IN ('NOT_STARTED', 'IN_PROGRESS', 'COMPLETED')",
            name="ck_organizations_valid_onboarding_status",
        ),
        sa.CheckConstraint(
            "default_language IN ('en-IN', 'ta-IN', 'hi-IN', 'kn-IN')",
            name="ck_organizations_valid_default_language",
        ),
    )
    op.create_index("ix_organizations_slug", "organizations", ["slug"], unique=True)
    op.create_index("ix_organizations_status", "organizations", ["status"], unique=False)
    op.create_index("ix_organizations_deleted_at", "organizations", ["deleted_at"], unique=False)

    op.create_table(
        "organization_settings",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("organization_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("preferred_languages", sa.JSON(), nullable=False),
        sa.Column(
            "default_voice_language",
            sa.String(length=10),
            nullable=False,
            server_default="en-IN",
        ),
        sa.Column(
            "default_country_code",
            sa.String(length=2),
            nullable=False,
            server_default="IN",
        ),
        sa.Column("date_format", sa.String(length=20), nullable=False, server_default="YYYY-MM-DD"),
        sa.Column("time_format", sa.String(length=10), nullable=False, server_default="24h"),
        sa.Column("currency", sa.String(length=3), nullable=False, server_default="INR"),
        sa.Column("business_hours", sa.JSON(), nullable=False),
        sa.Column("weekend_configuration", sa.JSON(), nullable=False),
        sa.Column(
            "email_notifications_enabled",
            sa.Boolean(),
            nullable=False,
            server_default=sa.false(),
        ),
        sa.Column(
            "sms_notifications_enabled",
            sa.Boolean(),
            nullable=False,
            server_default=sa.false(),
        ),
        sa.Column(
            "whatsapp_notifications_enabled",
            sa.Boolean(),
            nullable=False,
            server_default=sa.false(),
        ),
        sa.Column("ai_voice_enabled", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column(
            "call_recording_enabled",
            sa.Boolean(),
            nullable=False,
            server_default=sa.false(),
        ),
        sa.Column(
            "human_approval_required",
            sa.Boolean(),
            nullable=False,
            server_default=sa.true(),
        ),
        sa.Column(
            "maximum_call_duration_seconds",
            sa.Integer(),
            nullable=False,
            server_default="300",
        ),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id", name="pk_organization_settings"),
        sa.ForeignKeyConstraint(
            ["organization_id"],
            ["organizations.id"],
            name="fk_organization_settings_organization_id_organizations",
            ondelete="RESTRICT",
        ),
        sa.UniqueConstraint("organization_id", name="uq_organization_settings_organization_id"),
        sa.CheckConstraint(
            "default_voice_language IN ('en-IN', 'ta-IN', 'hi-IN', 'kn-IN')",
            name="ck_organization_settings_valid_default_voice_language",
        ),
        sa.CheckConstraint(
            "maximum_call_duration_seconds >= 30 AND maximum_call_duration_seconds <= 3600",
            name="ck_organization_settings_valid_max_call_duration",
        ),
    )
    op.create_index(
        "ix_organization_settings_organization_id",
        "organization_settings",
        ["organization_id"],
        unique=True,
    )

    # Enable PostgreSQL Row Level Security with transaction-local tenant context
    if op.get_bind().dialect.name == "postgresql":
        op.execute("ALTER TABLE organization_settings ENABLE ROW LEVEL SECURITY")
        op.execute("ALTER TABLE organization_settings FORCE ROW LEVEL SECURITY")
        op.execute(
            """
            CREATE POLICY tenant_isolation_organization_settings
            ON organization_settings
            USING (
                organization_id = NULLIF(current_setting('app.current_org_id', true), '')::uuid
            )
            WITH CHECK (
                organization_id = NULLIF(current_setting('app.current_org_id', true), '')::uuid
            )
            """
        )


def downgrade() -> None:
    if op.get_bind().dialect.name == "postgresql":
        op.execute(
            "DROP POLICY IF EXISTS tenant_isolation_organization_settings ON organization_settings"
        )
    op.drop_index("ix_organization_settings_organization_id", table_name="organization_settings")
    op.drop_table("organization_settings")
    op.drop_index("ix_organizations_deleted_at", table_name="organizations")
    op.drop_index("ix_organizations_status", table_name="organizations")
    op.drop_index("ix_organizations_slug", table_name="organizations")
    op.drop_table("organizations")
