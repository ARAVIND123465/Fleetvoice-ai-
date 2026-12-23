# Analytics Definitions & Query Strategy

| Metric | Formula | Source Tables | Strategy |
|--------|---------|---------------|----------|
| Total calls | `COUNT(conversations.id)` filtered by org & date | `conversations` | Live indexed query |
| Completed calls | `COUNT(*) FILTER (WHERE status = 'completed')` | `conversations` | Live query |
| Failed calls | `COUNT(*) FILTER (WHERE status = 'failed')` | `conversations` | Live query |
| Avg call duration | `AVG(duration_seconds)` | `conversations` | Aggregate table (daily) |
| AI resolution rate | `SUM(resolved_by_ai::int) / NULLIF(COUNT(*), 0)` | `call_outcomes` | Daily aggregate |
| Human escalation rate | `SUM(escalated::int) / NULLIF(COUNT(*), 0)` | `call_outcomes` | Daily aggregate |
| Language distribution | `COUNT(*) GROUP BY detected_language` | `conversations` | Live / materialized view |
| Voice response latency | `PERCENTILE_CONT(0.95)` of STT + LLM + TTS ms | `call_sessions` | Daily aggregate |
| Shipment delay rate | `COUNT(*) FILTER (WHERE status = 'DELAYED') / NULLIF(COUNT(*), 0)` | `shipments` | Live indexed query |
| Avg incident resolution time | `AVG(resolved_at - created_at)` | `incidents`, `incident_resolutions` | Aggregate table |
| Provider usage | `SUM(quantity) GROUP BY metric_type` | `usage_records` | `usage_aggregates` |
| Cost per conversation | `SUM(usage_records.quantity * unit_price) / NULLIF(COUNT(DISTINCT conversation_id), 0)` | `usage_records`, `conversations` | Materialized view (future) |
