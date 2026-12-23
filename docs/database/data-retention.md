# Data Retention & Deletion Policy

| Data Category | Default Retention (Configurable) | Deletion Method |
|---------------|----------------------------------|-----------------|
| `vehicle_location_events` | 90 days hot (archive >90 days) | Scheduled partition drop / batched purge |
| `call_events` | 180 days | Batched purge |
| `conversation_messages` / `transcripts` | 365 days (or org policy) | Anonymize PII on deletion request while preserving anonymized aggregate counts |
| `conversation_memory` / `agent_checkpoints` | 30 days after last turn (TTL) | Hard delete expired rows |
| `public_demo` sessions | 24 hours | Automated hard delete |
| `password_reset_tokens` / `email_verification_tokens` | 24 hours after expiry | Hard delete |
| `user_sessions` | 30 days after expiry/revocation | Hard delete |
| `shipments` / `incidents` / `approval_requests` | 3 years (operational) | Soft-archive (`deleted_at` / `status`) |
| `invoices` / `payment_transactions` / `usage_records` | 7 years (compliance) | Immutable archive; never hard-delete |
| `audit_logs` / `security_events` | 7 years (compliance) | Append-only cold archive |

## Data Subject Deletion Procedure (Scenario 8)
When a user requests deletion of conversation data:
1. Verify tenant authorization and record an `audit_logs` entry.
2. Delete/nullify `conversation_memory`, `agent_checkpoints`, and `extracted_entities` tied to the conversation.
3. Redact PII in `transcripts` and `conversation_messages` (`body = '[REDACTED]'`, `redacted_at = now()`), preserving anonymized operational metrics and audit integrity.
