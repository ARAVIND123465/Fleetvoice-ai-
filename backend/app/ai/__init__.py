"""FleetVoice AI modular Artificial Intelligence architecture package.

Subpackages prepare clean domain boundaries for upcoming AI phases:
- llm: Language model provider abstractions, structured tool-calling & fallback policies
- speech: Streaming Speech-to-Text (STT) & Text-to-Speech (TTS) across EN/TA/HI/KN
- agents: Voice & logistics exception-handling agent state machines & human approval gates
- memory: Scoped short-term call context & multi-tenant operational memory isolation
- tools: Typed, RBAC-checked logistics business tool adapters (fleet, delays, ETA, depot)
- rag: Document chunking, indexing, and tenant-isolated retrieval pipelines
- prompts: Versioned multilingual prompt templates and safety guardrails
- evaluation: Offline latency, accuracy, hallucination & guardrail regression test harnesses

No external AI SDKs or provider credentials are wired during the Core Foundation phase.
"""
