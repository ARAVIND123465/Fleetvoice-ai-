# Shipments (`shipments` & `shipment_number_counters`)

- `UNIQUE (organization_id, shipment_number)` allows Company A and Company B to both hold `SHP-4812`.
- Per-org `shipment_number_counters` generates monotonic `SHP-000001` references without `SELECT MAX + 1`.
- Cargo weight validation ensures assigned load does not exceed vehicle `capacity_kg`.
