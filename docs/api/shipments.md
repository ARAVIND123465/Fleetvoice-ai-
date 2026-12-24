# Shipments & Tracking API

Protected under `/api/v1/shipments` (closed by default `401` until Phase 4 auth):
- `GET /shipments/summary` (static route registered before `/{shipment_id}`)
- `POST/GET /shipments`, `GET /shipments/{shipment_id}`, `PATCH .../status`, `POST .../cancel`, `POST .../assign`, `GET .../stops`
- `GET .../tracking`, `GET .../delay-status`, `POST .../eta-proposals`, `POST .../eta-proposals/{proposal_id}/confirm`, `GET .../eta-history`
- `POST .../exceptions`, `POST .../confirm-delivery`
