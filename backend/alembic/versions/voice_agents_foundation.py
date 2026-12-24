"""Create voice_agents, versions, voice_configurations, languages, tools, escalations & templates.

Revision ID: 20261223_voice_agents
Revises: 20261223_users_rbac
Create Date: 2026-12-23
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "20261223_voice_agents"
down_revision: str | None = "20261223_users_rbac"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "agent_templates",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("slug", sa.String(length=80), nullable=False),
        sa.Column("name", sa.String(length=120), nullable=False),
        sa.Column("description", sa.String(length=400), nullable=False),
        sa.Column("category", sa.String(length=40), nullable=False),
        sa.Column("suggested_instructions", sa.Text(), nullable=False),
        sa.Column("suggested_greeting", sa.Text(), nullable=False),
        sa.Column("suggested_tools", sa.JSON(), nullable=False),
        sa.Column(
            "default_tone", sa.String(length=30), nullable=False, server_default="PROFESSIONAL"
        ),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id", name="pk_agent_templates"),
        sa.UniqueConstraint("slug", name="uq_agent_templates_slug"),
    )

    op.create_table(
        "voice_agents",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("organization_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("name", sa.String(length=140), nullable=False),
        sa.Column("slug", sa.String(length=120), nullable=False),
        sa.Column("description", sa.String(length=400), nullable=True),
        sa.Column("agent_type", sa.String(length=40), nullable=False, server_default="CUSTOM"),
        sa.Column("agent_category", sa.String(length=40), nullable=False, server_default="CUSTOM"),
        sa.Column("status", sa.String(length=20), nullable=False, server_default="DRAFT"),
        sa.Column("current_draft_version_id", sa.Uuid(as_uuid=True), nullable=True),
        sa.Column("published_version_id", sa.Uuid(as_uuid=True), nullable=True),
        sa.Column("created_by", sa.Uuid(as_uuid=True), nullable=True),
        sa.Column("updated_by", sa.Uuid(as_uuid=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("archived_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("deleted_at", sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint("id", name="pk_voice_agents"),
        sa.ForeignKeyConstraint(["organization_id"], ["organizations.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(["created_by"], ["users.id"], ondelete="SET NULL"),
        sa.ForeignKeyConstraint(["updated_by"], ["users.id"], ondelete="SET NULL"),
        sa.UniqueConstraint("organization_id", "slug", name="uq_voice_agents_org_slug"),
        sa.UniqueConstraint("organization_id", "id", name="uq_voice_agents_org_id"),
        sa.CheckConstraint(
            "status IN ('DRAFT', 'ACTIVE', 'PAUSED', 'ARCHIVED')",
            name="ck_voice_agents_valid_status",
        ),
    )
    op.create_index("ix_voice_agents_org_status", "voice_agents", ["organization_id", "status"])
    op.create_index("ix_voice_agents_deleted_at", "voice_agents", ["deleted_at"])

    op.create_table(
        "agent_versions",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("organization_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("agent_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("version_number", sa.Integer(), nullable=False),
        sa.Column("version_status", sa.String(length=20), nullable=False, server_default="DRAFT"),
        sa.Column("tone", sa.String(length=30), nullable=False, server_default="PROFESSIONAL"),
        sa.Column("system_prompt", sa.Text(), nullable=False),
        sa.Column("greeting_message", sa.Text(), nullable=False),
        sa.Column("closing_message", sa.Text(), nullable=True),
        sa.Column("fallback_message", sa.Text(), nullable=True),
        sa.Column("llm_provider", sa.String(length=40), nullable=False, server_default="gemini"),
        sa.Column(
            "llm_model", sa.String(length=80), nullable=False, server_default="gemini-2.5-flash"
        ),
        sa.Column("temperature", sa.Float(), nullable=False, server_default="0.3"),
        sa.Column("maximum_response_tokens", sa.Integer(), nullable=False, server_default="512"),
        sa.Column(
            "maximum_call_duration_seconds", sa.Integer(), nullable=False, server_default="300"
        ),
        sa.Column("interruption_enabled", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("silence_timeout_seconds", sa.Integer(), nullable=False, server_default="10"),
        sa.Column("change_summary", sa.String(length=300), nullable=True),
        sa.Column("revision", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("created_by", sa.Uuid(as_uuid=True), nullable=True),
        sa.Column("published_by", sa.Uuid(as_uuid=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("published_at", sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint("id", name="pk_agent_versions"),
        sa.ForeignKeyConstraint(["organization_id"], ["organizations.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(
            ["organization_id", "agent_id"],
            ["voice_agents.organization_id", "voice_agents.id"],
            name="fk_agent_versions_org_agent",
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(["created_by"], ["users.id"], ondelete="SET NULL"),
        sa.ForeignKeyConstraint(["published_by"], ["users.id"], ondelete="SET NULL"),
        sa.UniqueConstraint("agent_id", "version_number", name="uq_agent_versions_agent_ver"),
        sa.UniqueConstraint("organization_id", "id", name="uq_agent_versions_org_id"),
        sa.CheckConstraint(
            "version_status IN ('DRAFT', 'PUBLISHED', 'ARCHIVED')",
            name="ck_agent_versions_valid_version_status",
        ),
    )

    op.create_table(
        "voice_configurations",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("organization_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("agent_version_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column(
            "stt_provider", sa.String(length=40), nullable=False, server_default="elevenlabs"
        ),
        sa.Column("stt_model", sa.String(length=60), nullable=False, server_default="scribe_v3"),
        sa.Column(
            "tts_provider", sa.String(length=40), nullable=False, server_default="elevenlabs"
        ),
        sa.Column("tts_model", sa.String(length=60), nullable=False, server_default="eleven_v3"),
        sa.Column("voice_id", sa.String(length=120), nullable=True),
        sa.Column("voice_display_name", sa.String(length=120), nullable=True),
        sa.Column("speaking_speed", sa.Float(), nullable=False, server_default="1.0"),
        sa.Column("stability", sa.Float(), nullable=False, server_default="0.5"),
        sa.Column("similarity_boost", sa.Float(), nullable=False, server_default="0.75"),
        sa.Column("style", sa.Float(), nullable=False, server_default="0.0"),
        sa.Column(
            "output_audio_format",
            sa.String(length=40),
            nullable=False,
            server_default="mp3_44100_128",
        ),
        sa.Column("interruption_enabled", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column(
            "voice_activity_detection_enabled",
            sa.Boolean(),
            nullable=False,
            server_default=sa.true(),
        ),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id", name="pk_voice_configurations"),
        sa.ForeignKeyConstraint(["organization_id"], ["organizations.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(
            ["organization_id", "agent_version_id"],
            ["agent_versions.organization_id", "agent_versions.id"],
            name="fk_voice_configs_org_version",
            ondelete="CASCADE",
        ),
        sa.UniqueConstraint("agent_version_id", name="uq_voice_configurations_agent_version_id"),
    )

    op.create_table(
        "agent_languages",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("organization_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("agent_version_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("language_code", sa.String(length=10), nullable=False),
        sa.Column("is_default", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("is_enabled", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("language_specific_greeting", sa.Text(), nullable=True),
        sa.Column("language_specific_fallback", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id", name="pk_agent_languages"),
        sa.ForeignKeyConstraint(["organization_id"], ["organizations.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(
            ["organization_id", "agent_version_id"],
            ["agent_versions.organization_id", "agent_versions.id"],
            name="fk_agent_languages_org_version",
            ondelete="CASCADE",
        ),
        sa.UniqueConstraint(
            "agent_version_id", "language_code", name="uq_agent_languages_ver_code"
        ),
    )

    op.create_table(
        "agent_tools",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("organization_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("agent_version_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("tool_identifier", sa.String(length=80), nullable=False),
        sa.Column("is_enabled", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("approval_required", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("configuration", sa.JSON(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id", name="pk_agent_tools"),
        sa.ForeignKeyConstraint(["organization_id"], ["organizations.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(
            ["organization_id", "agent_version_id"],
            ["agent_versions.organization_id", "agent_versions.id"],
            name="fk_agent_tools_org_version",
            ondelete="CASCADE",
        ),
        sa.UniqueConstraint("agent_version_id", "tool_identifier", name="uq_agent_tools_ver_tool"),
    )

    op.create_table(
        "agent_escalations",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("organization_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("agent_version_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column(
            "human_escalation_enabled", sa.Boolean(), nullable=False, server_default=sa.true()
        ),
        sa.Column("max_clarification_attempts", sa.Integer(), nullable=False, server_default="3"),
        sa.Column(
            "escalate_on_repeated_stt_failure",
            sa.Boolean(),
            nullable=False,
            server_default=sa.true(),
        ),
        sa.Column(
            "escalate_on_human_request", sa.Boolean(), nullable=False, server_default=sa.true()
        ),
        sa.Column("escalate_on_breakdown", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column(
            "escalate_on_provider_failure", sa.Boolean(), nullable=False, server_default=sa.true()
        ),
        sa.Column(
            "target_role_slug", sa.String(length=80), nullable=False, server_default="dispatcher"
        ),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id", name="pk_agent_escalations"),
        sa.ForeignKeyConstraint(["organization_id"], ["organizations.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(
            ["organization_id", "agent_version_id"],
            ["agent_versions.organization_id", "agent_versions.id"],
            name="fk_agent_escalations_org_version",
            ondelete="CASCADE",
        ),
        sa.UniqueConstraint("agent_version_id", name="uq_agent_escalations_agent_version_id"),
    )


def downgrade() -> None:
    op.drop_table("agent_escalations")
    op.drop_table("agent_tools")
    op.drop_table("agent_languages")
    op.drop_table("voice_configurations")
    op.drop_table("agent_versions")
    op.drop_index("ix_voice_agents_deleted_at", table_name="voice_agents")
    op.drop_index("ix_voice_agents_org_status", table_name="voice_agents")
    op.drop_table("voice_agents")
    op.drop_table("agent_templates")
