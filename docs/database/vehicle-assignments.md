# Vehicle Assignments (`vehicle_assignments`)

Tracks `SCHEDULED`, `ACTIVE`, `COMPLETED`, and `CANCELLED` primary driver-to-vehicle assignments.
- Rejects suspended/archived drivers, unavailable/breakdown/maintenance vehicles, and active/scheduled conflicts with HTTP `409`.
- Atomic reassignment closes the prior assignment and creates the new one while preserving history.
