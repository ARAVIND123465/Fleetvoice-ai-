# LangGraph Agent Architecture

## Overview

AI Task 08 transforms FleetVoice AI into a stateful, policy-governed LangGraph agentic orchestrator while preserving Gemini LLM, ElevenLabs STT/TTS, WebSocket streaming, multilingual routing, and the existing React design system.

All planning workflows run strictly in non-executing planning mode (`AGENT_TOOL_EXECUTION_ENABLED=false`). No dispatches, replacement vehicles, database mutations, or external notifications are executed automatically.

## Graph Flow

```mermaid
flowchart TD
    START([START]) --> IV[input_validation]
    IV -->|INVALID_INPUT / TOO_LONG| EH[error_handler]
    IV -->|Valid| SC[safety_check]
    SC -->|BLOCKED| RG[response_generator]
    SC -->|SAFE / CAUTION| CB[context_builder]
    CB --> IC[intent_classifier]
    IC -->|Provider Error| EH
    IC -->|Validated Intent| EE[entity_extractor]
    EE --> WR[workflow_router]

    WR -->|VEHICLE_BREAKDOWN| WB[workflow_breakdown]
    WR -->|SHIPMENT_TRACKING| WST[workflow_shipment_tracking]
    WR -->|DELIVERY_DELAY| WDD[workflow_delivery_delay]
    WR -->|WAREHOUSE_WAITING| WWW[workflow_warehouse_waiting]
    WR -->|DRIVER_CHECK_IN| WDC[workflow_driver_checkin]
    WR -->|GENERAL / LANGUAGE / HUMAN / UNKNOWN| WGA[workflow_general_assistant]

    WB --> INF[information_collector]
    WST --> INF
    WDD --> INF
    WWW --> INF
    WDC --> INF
    WGA --> INF

    INF -->|Has Proposed Actions| AP[action_planner]
    INF -->|No Proposed Actions| RG
    AP --> AG[approval_gate]
    AG --> RG

    RG -->|Provider Error| EH
    RG -->|Success| END_NODE([END])
    EH --> END_NODE
```

## Integration with Voice & Public Demo

- When `AGENT_ENGINE_ENABLED=true`, batch `/api/v1/ai/speech/converse` and real-time `WS /api/v1/ai/voice/realtime` route transcripts cleanly through `AgentOrchestrationService` instead of calling `LogisticsChatService.chat()`, preventing duplicate Gemini response generation.
- When `AGENT_ENGINE_ENABLED=false` (default), direct Gemini behavior from AI Tasks 01–06 remains untouched.
- Internal Voice AI Lab (`src/features/voice-ai/`) optionally renders sanitized agent operational status via `AgentOperationalPanel` without exposing system prompts or model reasoning.
