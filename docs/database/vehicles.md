# Vehicles (`vehicles`)

Tenant-scoped fleet assets with `normalize_registration_number()` (`TN 38 AB 1234` → `TN38AB1234`).
- Unique `(organization_id, vehicle_code)` and `(organization_id, normalized_registration_number)`.
- Non-negative `odometer_km` and positive `capacity_kg` / `capacity_volume_m3`.
