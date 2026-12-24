# ETA Management & Delay Detection

- `shipment_eta_history` preserves `original_eta`, tracks `PROPOSED` → `CONFIRMED` updates, and calculates delay minutes relative to `promised_delivery_at`.
- `evaluate_delivery_delay()` (`backend/app/services/delay_detection_service.py`) returns `ON_TIME`, `AT_RISK`, `DELAYED`, `OVERDUE`, `DELIVERED_ON_TIME`, `DELIVERED_LATE`, or `UNKNOWN`.
