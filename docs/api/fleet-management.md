# Fleet Management API

Mounted under `/api/v1` (closed by default `401` until Phase 4 auth):
- `GET /fleet/summary`
- `POST/GET /depots`, `POST/GET /warehouses`
- `POST/GET /drivers`, `GET/PATCH/DELETE /drivers/{driver_id}`, `PATCH .../status`, `PATCH .../availability`, `GET .../status-history`
- `POST/GET /vehicles`, `GET/PATCH /vehicles/{vehicle_id}`, `PATCH .../status`, `POST .../locations`, `GET .../location`, `GET .../location-history`
- `POST/GET /fleet/assignments`, `POST .../complete`, `POST .../cancel`, `POST .../reassign`
- `POST/GET /fleet/maintenance`, `POST .../start`, `POST .../complete`
