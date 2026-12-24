"""Comprehensive tests for Phase 3 Task 05: Voice Agents, Versioning, Resolver & Templates."""

import asyncio

from fastapi.testclient import TestClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.ai.agents.configuration_resolver import AgentConfigurationResolver, ExecutionMode
from app.core.config import Settings
from app.core.rbac import seed_default_org_roles, seed_permission_catalog
from app.core.tenancy import AuthenticatedPrincipal
from app.db.async_session import get_async_db
from app.db.base import Base
from app.dependencies.organization import get_current_principal
from app.main import create_app
from app.models.organization import Organization
from app.schemas.user import UserCreateRequest
from app.services.authorization_service import AuthorizationService
from app.services.voice_agent_service import seed_agent_templates


def _setup_agent_env():
    engine = create_async_engine("sqlite+aiosqlite:///:memory:")
    factory = async_sessionmaker(
        bind=engine,
        class_=AsyncSession,
        autoflush=False,
        expire_on_commit=False,
    )

    async def _init() -> dict:
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        async with factory() as session:
            await seed_permission_catalog(session)
            await seed_agent_templates(session)
            org_a = Organization(name="Company A", slug="company-a")
            org_b = Organization(name="Company B", slug="company-b")
            session.add_all([org_a, org_b])
            await session.flush()

            roles_a = await seed_default_org_roles(session, org_a.id)
            roles_b = await seed_default_org_roles(session, org_b.id)

            auth = AuthorizationService(session)
            owner_a = await auth.create_user(
                UserCreateRequest(first_name="OwnerA", email="ownera@example.com")
            )
            viewer_a = await auth.create_user(
                UserCreateRequest(first_name="ViewerA", email="viewera@example.com")
            )
            await auth.add_member(
                organization_id=org_a.id,
                user_id=owner_a.id,
                role_id=roles_a["organization-owner"].id,
            )
            await auth.add_member(
                organization_id=org_a.id,
                user_id=viewer_a.id,
                role_id=roles_a["viewer"].id,
            )
            owner_b = await auth.create_user(
                UserCreateRequest(first_name="OwnerB", email="ownerb@example.com")
            )
            await auth.add_member(
                organization_id=org_b.id,
                user_id=owner_b.id,
                role_id=roles_b["organization-owner"].id,
            )
            await session.commit()
            return {
                "org_a": org_a.id,
                "org_b": org_b.id,
                "owner_a": owner_a.id,
                "viewer_a": viewer_a.id,
                "owner_b": owner_b.id,
            }

    ids = asyncio.run(_init())
    app = create_app(
        Settings(_env_file=None, APP_ENV="test", DATABASE_ENABLED=False)  # type: ignore[call-arg]
    )

    async def _override_db():
        async with factory() as session:
            yield session

    app.dependency_overrides[get_async_db] = _override_db
    return app, engine, factory, ids


def test_agent_lifecycle_versioning_validation_and_resolver() -> None:
    app, engine, factory, ids = _setup_agent_env()
    client = TestClient(app)

    owner_a = AuthenticatedPrincipal(
        user_id=ids["owner_a"],
        authorized_org_ids=frozenset({ids["org_a"]}),
    )
    app.dependency_overrides[get_current_principal] = lambda: owner_a

    # 1. Create draft Priya (incomplete instructions -> cannot publish yet)
    res = client.post(
        "/api/v1/voice-agents",
        json={
            "name": "Priya",
            "description": "Tamil driver check-in assistant",
            "agent_type": "DRIVER_CHECK_IN",
            "default_language": "ta-IN",
            "languages": ["ta-IN", "en-IN"],
            "tone": "FRIENDLY",
            "llm_provider": "gemini",
            "stt_provider": "elevenlabs",
            "tts_provider": "elevenlabs",
            "interruption_enabled": True,
            "maximum_call_duration_seconds": 300,
            "human_escalation_enabled": True,
        },
    )
    assert res.status_code == 201, res.text
    agent_id = res.json()["id"]
    assert res.json()["status"] == "DRAFT"

    # Duplicate slug rejected
    dup = client.post("/api/v1/voice-agents", json={"name": "Priya"})
    assert dup.status_code == 409

    # Publish fails validation while instructions/greeting missing
    bad_pub = client.post(f"/api/v1/voice-agents/{agent_id}/publish")
    assert bad_pub.status_code == 422

    # Invalid tool / approval bypass rejected at validation
    bad_draft = client.patch(
        f"/api/v1/voice-agents/{agent_id}/draft",
        json={
            "system_prompt": "You are Priya, a helpful Tamil logistics assistant.",
            "greeting_message": "வணக்கம்!",
            "tools": [
                {
                    "tool_identifier": "incident_create",
                    "is_enabled": True,
                    "approval_required": False,
                }
            ],
        },
    )
    assert bad_draft.status_code == 200
    val_fail = client.post(f"/api/v1/voice-agents/{agent_id}/validate")
    assert val_fail.json()["valid"] is False

    # Fix tool approval & publish v1
    rev = bad_draft.json()["revision"]
    # Optimistic locking mismatch rejected with 409
    stale = client.patch(
        f"/api/v1/voice-agents/{agent_id}/draft",
        json={"expected_revision": 1, "greeting_message": "Stale"},
    )
    assert stale.status_code == 409

    fixed = client.patch(
        f"/api/v1/voice-agents/{agent_id}/draft",
        json={
            "expected_revision": rev,
            "tools": [
                {
                    "tool_identifier": "incident_create",
                    "is_enabled": True,
                    "approval_required": True,
                }
            ],
        },
    )
    assert fixed.status_code == 200
    pub_v1 = client.post(f"/api/v1/voice-agents/{agent_id}/publish")
    assert pub_v1.status_code == 200
    v1_id = pub_v1.json()["id"]
    assert pub_v1.json()["version_status"] == "PUBLISHED"

    # Editing an ACTIVE agent creates separate DRAFT v2 without altering published v1
    v2_patch = client.patch(
        f"/api/v1/voice-agents/{agent_id}/draft",
        json={"greeting_message": "Hello updated draft v2!"},
    )
    assert v2_patch.status_code == 200
    assert v2_patch.json()["version_number"] == 2
    assert v2_patch.json()["version_status"] == "DRAFT"

    # Runtime resolver: PRODUCTION resolves v1; PREVIEW resolves v2
    async def _check_resolver() -> None:
        async with factory() as session:
            resolver = AgentConfigurationResolver(session)
            prod = await resolver.resolve(
                organization_id=ids["org_a"],
                agent_id=v1_agent_uuid,
                mode=ExecutionMode.PRODUCTION,
            )
            assert prod.version_number == 1
            assert prod.greeting_message == "வணக்கம்!"
            preview = await resolver.resolve(
                organization_id=ids["org_a"],
                agent_id=v1_agent_uuid,
                mode=ExecutionMode.PREVIEW,
            )
            assert preview.version_number == 2
            assert preview.greeting_message == "Hello updated draft v2!"

    import uuid as _uuid

    v1_agent_uuid = _uuid.UUID(agent_id)
    asyncio.run(_check_resolver())

    # Publish v2, then rollback to v1 -> creates v3 PUBLISHED
    assert client.post(f"/api/v1/voice-agents/{agent_id}/publish").status_code == 200
    rb = client.post(
        f"/api/v1/voice-agents/{agent_id}/rollback",
        json={"target_version_id": v1_id},
    )
    assert rb.status_code == 200
    assert rb.json()["version_number"] == 3
    assert rb.json()["greeting_message"] == "வணக்கம்!"

    # Pause -> PRODUCTION resolver rejects paused agent
    assert client.post(f"/api/v1/voice-agents/{agent_id}/pause").status_code == 200

    async def _check_paused() -> None:
        async with factory() as session:
            resolver = AgentConfigurationResolver(session)
            try:
                await resolver.resolve(
                    organization_id=ids["org_a"],
                    agent_id=v1_agent_uuid,
                    mode=ExecutionMode.PRODUCTION,
                )
                raise AssertionError("Expected AGENT_NOT_ACTIVE")
            except Exception as exc:
                assert getattr(exc, "status_code", None) == 409

    asyncio.run(_check_paused())

    # Resume, duplicate, archive, restore, soft-delete
    assert client.post(f"/api/v1/voice-agents/{agent_id}/resume").status_code == 200
    dup_agent = client.post(f"/api/v1/voice-agents/{agent_id}/duplicate")
    assert dup_agent.status_code == 201
    assert client.post(f"/api/v1/voice-agents/{agent_id}/archive").status_code == 200
    assert client.post(f"/api/v1/voice-agents/{agent_id}/restore").status_code == 200

    # Templates API
    tpls = client.get("/api/v1/agent-templates")
    assert tpls.status_code == 200
    assert len(tpls.json()) == 7
    from_tpl = client.post(
        f"/api/v1/agent-templates/{tpls.json()[0]['id']}/create-agent",
        json={"name": "Template Agent One", "default_language": "en-IN"},
    )
    assert from_tpl.status_code == 201

    # Cross-tenant isolation: Company B cannot access Company A's agent
    owner_b = AuthenticatedPrincipal(
        user_id=ids["owner_b"],
        authorized_org_ids=frozenset({ids["org_b"]}),
    )
    app.dependency_overrides[get_current_principal] = lambda: owner_b
    assert client.get(f"/api/v1/voice-agents/{agent_id}").status_code == 404

    # RBAC: Viewer in Company A cannot create/publish/delete agents
    viewer_a = AuthenticatedPrincipal(
        user_id=ids["viewer_a"],
        authorized_org_ids=frozenset({ids["org_a"]}),
    )
    app.dependency_overrides[get_current_principal] = lambda: viewer_a
    assert client.post("/api/v1/voice-agents", json={"name": "Unauthorized"}).status_code == 403
    assert client.delete(f"/api/v1/voice-agents/{agent_id}").status_code == 403

    asyncio.run(engine.dispose())
