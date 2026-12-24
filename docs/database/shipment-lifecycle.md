# Shipment Lifecycle

Normal flow: `CREATED` → `ASSIGNED` → `READY_FOR_PICKUP` → `PICKED_UP` → `IN_TRANSIT` → `OUT_FOR_DELIVERY` → `DELIVERED`.
Exception/return states: `AT_WAREHOUSE`, `DELIVERY_FAILED`, `RETURN_IN_TRANSIT`, `RETURNED`, `CANCELLED`.
Delivery before pickup is blocked (`409`). Every status change writes an append-only `shipment_events` row.
