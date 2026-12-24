# Vehicle Maintenance (`vehicle_maintenance_records`)

Starting maintenance transitions `AVAILABLE` vehicles to `UNDER_MAINTENANCE` and blocks assignments; completing restores `AVAILABLE` only when no `BREAKDOWN` or other blocking status remains.
