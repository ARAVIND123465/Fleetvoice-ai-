"""Tests for strict cross-tenant isolation between Company A and Company B."""

import asyncio
import uuid

from fastapi.testclient import TestClient

from app.core.tenancy import AuthenticatedPrincipal
from app.dependencies.organization import get_current_principal
from tests.test_organizations import _make_test_env


def test_company_a_cannot_access_or_modify_company_b() -> None:
    admin = AuthenticatedPrincipal(
        user_id=uuid.uuid4(),
        authorized_org_ids=frozenset(),
        is_platform_admin=True,
        can_manage_org_status=True,
    )
    app, engine = _make_test_env(principal=admin)
    client = TestClient(app)

    org_a = uuid.UUID(client.post("/api/v1/organizations", json={"name": "Company A"}).json()["id"])
    org_b = uuid.UUID(client.post("/api/v1/organizations", json={"name": "Company B"}).json()["id"])

    # Switch principal to ordinary user belonging ONLY to Company A
    user_a = AuthenticatedPrincipal(
        user_id=uuid.uuid4(),
        authorized_org_ids=frozenset({org_a}),
        is_platform_admin=False,
        can_manage_org_status=False,
    )
    app.dependency_overrides[get_current_principal] = lambda: user_a

    # Company A can list ONLY itself
    listed = client.get("/api/v1/organizations")
    assert listed.status_code == 200
    assert listed.json()["total"] == 1
    assert listed.json()["items"][0]["id"] == str(org_a)

    # Company A can read its own settings
    assert client.get(f"/api/v1/organizations/{org_a}/settings").status_code == 200

    # Company A CANNOT read, update, or archive Company B
    assert client.get(f"/api/v1/organizations/{org_b}").status_code == 403
    assert client.get(f"/api/v1/organizations/{org_b}/settings").status_code == 403
    assert (
        client.patch(f"/api/v1/organizations/{org_b}", json={"city": "Hacked"}).status_code == 403
    )
    assert client.delete(f"/api/v1/organizations/{org_b}").status_code == 403

    # Ordinary user CANNOT create organizations or change status
    assert client.post("/api/v1/organizations", json={"name": "Rogue Org"}).status_code == 403
    assert (
        client.patch(
            f"/api/v1/organizations/{org_a}/status",
            json={"status": "SUSPENDED"},
        ).status_code
        == 403
    )

    asyncio.run(engine.dispose())
