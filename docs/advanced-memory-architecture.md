# Advanced Conversation Memory Architecture

## Overview

AI Task 09 unifies FleetVoice AI's conversation history, working memory, structured entity tracking, incremental summarization, language preferences, and token budgets under a single authoritative service (`UnifiedConversationMemoryManager`) backed by synchronized `InMemoryConversationStore` and LangGraph `InMemorySaver` threads.

```mermaid
flowchart LR
    U[User / Voice Turn] --> ST[Short-Term Memory]
    U --> EM[Entity Memory & Corrections]
    EM --> WM[Working Memory]
    EM --> WF[Workflow Switching & Snapshots]
    ST --> TOK[TokenBudgetManager]
    TOK -->|Over Trigger| SUM[Incremental Gemini Summarizer]
    SUM --> CB[ContextBuilder]
    WM --> CB
    EM --> CB
    LM[Language Memory] --> CB
    CB -->|Bounded Context| LG[LangGraph Agent / Gemini]
    LG --> CK[InMemorySaver Checkpoint]
```

## Memory Layers & Ownership

- **Short-Term Memory** (`short_term_memory.py`): Chronological messages with WebSocket retry deduplication (`turn_id` + content key) and delivery tracking (`generated`, `delivered_text`, `delivered_audio`, `partial_interrupted`).
- **Working Memory** (`working_memory.py`): Active user objective, verified operational slots, missing fields, and unexecuted proposed actions.
- **Entity Memory** (`entity_memory.py`): Structured vehicle/shipment/trip/incident IDs, locations, delays, safety confirmation, explicit correction events, and confirmed-vs-unconfirmed separation.
- **Workflow Memory** (`workflow_memory.py`): Clean transitions across workflows without mixing unrelated breakdown and shipment slots, plus explicit resumption.
- **Summary Memory & Summarizer** (`summary_memory.py`, `summarizer.py`): Incremental Gemini summaries updated only above threshold, keeping confirmed entities independent of free-text prose.
- **LangGraph Checkpoints** (`agents/checkpoints/memory_checkpointer.py`): Graph turn checkpoints linked tightly to `InMemoryConversationStore` for symmetric TTL/LRU eviction and explicit reset.

## Persistence Limitation

All memory records and LangGraph checkpoints currently reside in local Python process memory (`MEMORY_PERSISTENCE_ENABLED=false`). State is lost upon server restart and is not shared across multiple worker processes. Persistent storage will migrate cleanly into PostgreSQL/Redis during the database integration phase.
