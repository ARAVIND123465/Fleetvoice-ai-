# Vehicle Location History (`vehicle_location_events`)

- Check constraints validate `latitude` `[-90, 90]` and `longitude` `[-180, 180]`.
- `UNIQUE (organization_id, external_event_id)` prevents duplicate ingestion.
- Latest location queries sort by `recorded_at DESC` so late out-of-order events never overwrite newer positions.
