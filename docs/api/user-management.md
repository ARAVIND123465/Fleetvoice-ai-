# User, Member, Role, Permission & Invitation API

All endpoints fail closed with `401` until Phase 4 authentication connects `get_current_principal`.

- `GET /api/v1/users/me`, `PATCH /api/v1/users/me`, `GET /api/v1/users/me/organizations`
- `GET /api/v1/permissions`, `GET /api/v1/organizations/{organization_id}/me/permissions`
- `GET /api/v1/organizations/{organization_id}/members`, `GET/PATCH/DELETE .../members/{member_id}`
- `POST .../members/{member_id}/roles`, `DELETE .../members/{member_id}/roles/{role_id}`
- `GET/POST /api/v1/organizations/{organization_id}/roles`, `PATCH/DELETE .../roles/{role_id}`
- `GET/POST /api/v1/organizations/{organization_id}/invitations`, `DELETE .../invitations/{invitation_id}` (never returns raw tokens or `token_hash`)
