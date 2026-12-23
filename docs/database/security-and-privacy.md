# Security & Privacy Strategy

## 1. Data Classification
| Class | Examples | Protection |
|-------|----------|------------|
| **Restricted (Secrets)** | Password hashes, refresh/reset token hashes, external API vault refs | Argon2id password hashing; SHA-256 hashed opaque tokens; KMS/Secret Manager refs only (never raw keys). |
| **Sensitive PII** | Driver/user phones, emails, names, consent flags | TLS in transit, AES-256 at rest, masked in logs & Super Admin views, scoped by RLS. |
| **Operational Sensitive** | Conversation transcripts, vehicle GPS events, incident notes | Tenant RLS, access audit logging, configurable retention TTL. |
| **Audio Recordings** | Future raw call audio | **Disabled by default.** Future storage uses private object-storage URI + consent metadata + signed short-lived URLs; never store raw audio blobs in business tables. |
| **Financial** | Invoices, usage ledger, transaction refs | `numeric(14,4)`, immutable finalized rows, **zero card/PAN storage**. |

## 2. Controls
- **No plaintext passwords or tokens**: `password_hash`, `token_hash` only.
- **No provider API keys in DB**: `voice_configurations`, `integrations`, and `integration_configurations` store `secret_ref` identifiers pointing to environment/KMS vaults.
- **Immutable Audit Trail**: `audit_logs` revoke `UPDATE` / `DELETE` for application DB roles and support hash chaining (`previous_event_hash`, `event_hash`).
- **Public Demo Isolation**: `session_scope = 'public_demo'` rows hold `organization_id IS NULL` and can never query tenant rows.
- **Platform Admin Separation**: `platform_admins` require explicit audited access; hidden frontend URLs are never treated as authorization.
