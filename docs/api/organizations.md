# Organizations API Reference

All routes are mounted under `/api/v1/organizations` and **fail closed (`401`)** until Phase 3, Task 04 authentication is connected.

- `POST /api/v1/organizations` — Provision organization + default settings atomically (`201`, `409` duplicate slug, `422` validation).
- `GET /api/v1/organizations` — Paginated list scoped strictly to authorized organizations (`status`, `search`, `sort_desc`, `limit`, `offset`).
- `GET /api/v1/organizations/{organization_id}` — Fetch authorized organization profile (`200`, `403`, `404`).
- `PATCH /api/v1/organizations/{organization_id}` — Update allowed profile fields (`extra="forbid"` rejects `id`, `slug`, `status`).
- `PATCH /api/v1/organizations/{organization_id}/status` — Privileged lifecycle status transition (`ACTIVE`/`INACTIVE`/`SUSPENDED`/`ARCHIVED`).
- `DELETE /api/v1/organizations/{organization_id}` — Authorized soft-deletion (`204`).
- `GET /api/v1/organizations/{organization_id}/settings` — Fetch tenant-scoped settings (`200`).
- `PATCH /api/v1/organizations/{organization_id}/settings` — Update validated settings (`default_voice_language` must be inside `preferred_languages`).

## Sample Provisioning Payload
```json
{
  "name": "Sample Fleet Logistics",
  "slug": "sample-fleet-logistics",
  "business_type": "transportation",
  "business_email": "operations@example.com",
  "city": "Coimbatore",
  "state": "Tamil Nadu",
  "country_code": "IN",
  "timezone": "Asia/Kolkata",
  "default_language": "ta-IN"
}
```
