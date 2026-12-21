# Token Optimization & Incremental Summarization

## Configuration Defaults (`backend/app/core/config.py`)

| Setting | Default | Role |
| --- | --- | --- |
| `MEMORY_MAX_RECENT_MESSAGES` | `12` | Sliding message budget prior to summarization |
| `MEMORY_MAX_CONTEXT_TOKENS` | `6000` | Maximum context size including response reservation |
| `MEMORY_SUMMARY_MAX_TOKENS` | `500` | Upper bound for generated summary payload |
| `MEMORY_SUMMARY_TRIGGER_TOKENS` | `4000` | Token threshold enabling incremental summarization |
| `MEMORY_SUMMARIZATION_ENABLED` | `true` | Enables Gemini incremental summarization |

## Measured vs Estimated Accounting

- `TokenBudgetManager` uses `google-genai`'s `client.models.count_tokens(...)` when configured (`token_count_source="measured"`) and falls back to multilingual character estimation (`token_count_source="estimated"` accounting cleanly for dense Tamil/Hindi/Kannada scripts).
- When context exceeds `MEMORY_MAX_CONTEXT_TOKENS` minus reserved output headroom:
  1. Drops non-essential metadata and deduplicates repeats.
  2. Incrementally summarizes only older turns beyond `keep_recent_count` (never every single turn).
  3. Trims oldest messages only after a valid summary is recorded.
  4. Never truncates confirmed vehicle/shipment identifiers or the latest user prompt.
- On provider summarization error, builds a deterministic structured fallback summary without crashing or dropping active session facts.
