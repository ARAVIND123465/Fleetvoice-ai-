"""Tests for standardized error handling, Request ID middleware, and CORS headers."""

import logging

import pytest
from fastapi import APIRouter
from fastapi.testclient import TestClient
from pydantic import BaseModel

from app.core.config import Settings
from app.core.exceptions import ResourceNotFoundError
from app.main import create_app


def test_invalid_route_returns_standardized_404(client: TestClient) -> None:
    """Unknown routes return consistent 404 JSON envelope and matching request_id."""
    resp = client.get("/api/v1/nonexistent-endpoint")
    assert resp.status_code == 404
    body = resp.json()
    req_id = resp.headers.get("x-request-id")
    assert req_id
    assert body["error"]["code"] == "NOT_FOUND"
    assert body["error"]["request_id"] == req_id


def test_request_id_propagates_valid_id_and_rejects_unsafe_characters(
    client: TestClient,
) -> None:
    """Safe incoming X-Request-ID propagates; malformed characters trigger fresh UUID."""
    custom_id = "trace-qa-12345"
    res_valid = client.get("/api/v1/health", headers={"X-Request-ID": custom_id})
    assert res_valid.headers["x-request-id"] == custom_id

    res_unsafe = client.get("/api/v1/health", headers={"X-Request-ID": "bad\nvalue<script>"})
    assert res_unsafe.headers["x-request-id"] != "bad\nvalue<script>"
    assert len(res_unsafe.headers["x-request-id"]) >= 16


def test_validation_not_found_and_internal_errors_are_standardized(
    caplog: pytest.LogCaptureFixture,
) -> None:
    """Validation (422), domain 404, and unhandled 500 errors avoid leaking internals."""
    prod_settings = Settings(APP_ENV="production", DEBUG=False)
    app = create_app(prod_settings)

    router = APIRouter()

    class EchoPayload(BaseModel):
        count: int

    @router.post("/_test/validate")
    async def check_payload(payload: EchoPayload) -> dict[str, int]:
        return {"count": payload.count}

    @router.get("/_test/missing")
    async def check_missing() -> None:
        raise ResourceNotFoundError("Vehicle VIN was not found.")

    @router.get("/_test/crash")
    async def check_crash() -> None:
        raise RuntimeError("secret-db-credential-should-not-leak")

    app.include_router(router)

    with (
        caplog.at_level(logging.INFO),
        TestClient(app, raise_server_exceptions=False) as client,
    ):
        # Production disables docs
        assert client.get("/docs").status_code == 404

        res_422 = client.post("/_test/validate", json={"count": "invalid"})
        assert res_422.status_code == 422
        assert res_422.json()["error"]["code"] == "VALIDATION_ERROR"
        assert "details" not in res_422.json()["error"]

        res_404 = client.get("/_test/missing")
        assert res_404.status_code == 404
        assert res_404.json()["error"]["code"] == "NOT_FOUND"
        assert res_404.json()["error"]["message"] == "Vehicle VIN was not found."

        res_500 = client.get("/_test/crash")
        assert res_500.status_code == 500
        err_body = res_500.json()["error"]
        assert err_body["code"] == "INTERNAL_SERVER_ERROR"
        assert "secret-db-credential" not in err_body["message"]
        assert res_500.headers.get("x-request-id") == err_body["request_id"]


def test_cors_allows_configured_vite_origin_and_blocks_unknown(client: TestClient) -> None:
    """Configured frontend origin receives CORS headers; unknown origins do not."""
    allowed = client.options(
        "/api/v1/health",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert allowed.status_code == 200
    assert allowed.headers.get("access-control-allow-origin") == "http://localhost:5173"
    assert allowed.headers.get("access-control-allow-credentials") == "true"

    disallowed = client.get(
        "/api/v1/health",
        headers={"Origin": "https://untrusted.example.com"},
    )
    assert disallowed.status_code == 200
    assert "access-control-allow-origin" not in disallowed.headers
