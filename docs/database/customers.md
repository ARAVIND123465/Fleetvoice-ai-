# Customers & Addresses (`customers`, `customer_addresses`)

Tenant-scoped customer records separated from login `users`.
- `UNIQUE (organization_id, customer_code)`.
- Multiple addresses per customer (`PICKUP`, `DELIVERY`, `BILLING`, `OTHER`).
- Historical shipments preserve `address_snapshot` so address edits never rewrite history.
