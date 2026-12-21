"""Base constants, immutable configuration snapshot, and enumerations for Memory v2."""

from dataclasses import dataclass
from typing import Literal

from app.core.config import Settings

MemoryScope = Literal["internal", "public_demo"]

DeliveryStatus = Literal[
    "generated",
    "delivered_text",
    "delivered_audio",
    "partial_interrupted",
    "cancelled",
    "superseded",
]

EntityType = Literal[
    "vehicle_id",
    "shipment_id",
    "trip_id",
    "incident_id",
    "location",
    "destination",
    "warehouse_name",
    "delay_duration",
    "breakdown_description",
    "safety_confirmation",
    "preferred_language",
]

CRITICAL_IDENTIFIER_ENTITIES: frozenset[str] = frozenset(
    {"vehicle_id", "shipment_id", "trip_id", "incident_id"}
)


@dataclass(frozen=True)
class MemoryConfigSnapshot:
    """Validated runtime memory policy limits derived strictly from Settings."""

    enabled: bool
    max_recent_messages: int
    max_context_tokens: int
    summary_max_tokens: int
    summary_trigger_tokens: int
    session_ttl_seconds: int
    max_sessions: int
    max_entities_per_session: int
    max_message_characters: int
    summarization_enabled: bool
    persistence_enabled: bool

    @classmethod
    def from_settings(cls, settings: Settings) -> "MemoryConfigSnapshot":
        return cls(
            enabled=settings.MEMORY_ENABLED,
            max_recent_messages=settings.MEMORY_MAX_RECENT_MESSAGES,
            max_context_tokens=settings.MEMORY_MAX_CONTEXT_TOKENS,
            summary_max_tokens=settings.MEMORY_SUMMARY_MAX_TOKENS,
            summary_trigger_tokens=settings.MEMORY_SUMMARY_TRIGGER_TOKENS,
            session_ttl_seconds=settings.MEMORY_SESSION_TTL_SECONDS,
            max_sessions=settings.MEMORY_MAX_SESSIONS,
            max_entities_per_session=settings.MEMORY_MAX_ENTITIES_PER_SESSION,
            max_message_characters=settings.MEMORY_MAX_MESSAGE_CHARACTERS,
            summarization_enabled=settings.MEMORY_SUMMARIZATION_ENABLED,
            persistence_enabled=False,  # DB persistence disabled cleanly in Task 09
        )
