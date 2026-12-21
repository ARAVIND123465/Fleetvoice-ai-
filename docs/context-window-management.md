# Context Window Management & Relevance Filtering

## Centralized 7-Layer Assembly (`ContextBuilder`)

Every Gemini generation passes through `backend/app/ai/memory/context_builder.py` in exact order:
1. **Trusted system instructions**
2. **Server-controlled safety policies**
3. **Current workflow state** (`active_workflow`, `current_objective`, `missing_information`, pending actions)
4. **Confirmed entity facts & recent corrections**
5. **Untrusted conversation summary** (isolated inside `<untrusted_summary>...</untrusted_summary>`)
6. **Relevant recent messages** (filtered chronologically and deduplicated against the current turn)
7. **Current user message**

## Deterministic Relevance Prioritization

- Preserves critical safety confirmations, corrected entity messages, and interrupted assistant turns without introducing vector databases, embeddings, or external RAG services.
- Avoids duplicating the current turn when both short-term memory and prompt inputs contain the latest utterance.
