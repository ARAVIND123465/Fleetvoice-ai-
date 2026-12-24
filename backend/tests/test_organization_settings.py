"""Tests for tenant-scoped OrganizationSettings defaults & validation."""

import asyncio
import uuid

from fastapi.testclient import TestClient

from app.core.tenancy import AuthenticatedPrincipal
from tests.test_organizations import _make_test_env


def test_default_settings_safe_values_and_language_validation() -> None:
    admin = AuthenticatedPrincipal(
        user_id=uuid.uuid4(),
        authorized_org_ids=frozenset(),
        is_platform_admin=True,
        can_manage_org_status=True,
    )
    app, engine = _make_test_env(principal=admin)
    client = TestClient(app)

    created = client.post(
        "/api/v1/organizations",
        json={
            "name": "South Cargo Lines",
            "default_language": "ta-IN",
        },
    )
    assert created.status_code == 201
    org_id = created.json()["id"]

    # Default settings created atomically: recording OFF, human approval ON
    s_res = client.get(f"/api/v1/organizations/{org_id}/settings")
    assert s_res.status_code == 200
    data = s_res.json()
    assert data["call_recording_enabled"] is False
    assert data["human_approval_required"] is True
    assert data["default_voice_language"] == "ta-IN"
    assert data["preferred_languages"] == ["ta-IN"]

    # Valid multilingual update
    upd = client.patch(
        f"/api/v1/organizations/{org_id}/settings",
        json={
            "preferred_languages": ["en-IN", "ta-IN", "hi-IN"],
            "default_voice_language": "hi-IN",
            "maximum_call_duration_seconds": 600,
            "business_hours": {"start": "08:00", "end": "20:00"},
        },
    )
    assert upd.status_code == 200
    assert upd.json()["default_voice_language"] == "hi-IN"
    assert upd.json()["maximum_call_duration_seconds"] == 600

    # Default language NOT in preferred_languages rejected with 422
    bad_lang = client.patch(
        f"/api/v1/organizations/{org_id}/settings",
        json={
            "preferred_languages": ["en-IN"],
            "default_voice_language": "kn-IN",
        },
    )
    assert bad_lang.status_code == 422

    # Invalid business hours (start >= end) rejected with 422
    bad_hours = client.patch(
        f"/api/v1/organizations/{org_id}/settings",
        json={"business_hours": {"start": "19:00", "end": "09:00"}},
    )
    assert bad_hours.status_code == 422

    # Invalid call duration rejected with 422
    bad_dur = client.patch(
        f"/api/v1/organizations/{org_id}/settings",
        json={"maximum_call_duration_seconds": 5},
    )
    assert bad_dur.status_code == 422

    asyncio.run(engine.dispose())
