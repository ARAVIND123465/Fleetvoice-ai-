# Drivers (`drivers` & `driver_status_history`)

Tenant-scoped operational driver records separated from login `users`.
- Unique `(organization_id, driver_code)`.
- Languages: `en-IN`, `ta-IN`, `hi-IN`, `kn-IN`.
- Phone numbers are masked in list responses (`*********3210`) and gated by `drivers.contact.read` on detail responses.
- Status & availability changes append rows to `driver_status_history` atomically.
