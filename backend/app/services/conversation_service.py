"""Conversation persistence, transcripts, summaries, outcomes, retention & analytics."""

import math
import statistics
import uuid
from datetime import UTC, datetime

from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import AppAPIError
from app.models.call_analytics import CallMetric, CallOutcome, ConversationSummary
from app.models.conversation import (
    CallSession,
    CallStatus,
    Conversation,
    ExecutionMode,
)
from app.models.conversation_message import CallEvent, ConversationMessage, Transcript
from app.schemas.conversation import (
    CallAnalyticsResponse,
    LatencySummary,
    OutcomeUpdateRequest,
    StructuredSummaryPayload,
)


def _utc_now() -> datetime:
    return datetime.now(UTC)


def _to_utc(dt: datetime | None) -> datetime | None:
    if dt is None:
        return None
    return dt.replace(tzinfo=UTC) if dt.tzinfo is None else dt.astimezone(UTC)


class ConversationDomainService:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def create_conversation(
        self,
        *,
        organization_id: uuid.UUID | None,
        conversation_reference: str,
        execution_mode: ExecutionMode = ExecutionMode.PRODUCTION,
        conversation_type: str = "GENERAL_ENQUIRY",
        conversation_channel: str = "BROWSER_VOICE",
        primary_language: str = "en-IN",
        voice_agent_id: uuid.UUID | None = None,
        agent_version_id: uuid.UUID | None = None,
        driver_id: uuid.UUID | None = None,
        customer_id: uuid.UUID | None = None,
        shipment_id: uuid.UUID | None = None,
        retention_expires_at: datetime | None = None,
    ) -> Conversation:
        eff_org = None if execution_mode == ExecutionMode.PUBLIC_DEMO else organization_id
        conv = Conversation(
            organization_id=eff_org,
            conversation_reference=conversation_reference,
            execution_mode=execution_mode.value,
            conversation_type=conversation_type,
            conversation_channel=conversation_channel,
            primary_language=primary_language,
            voice_agent_id=voice_agent_id,
            agent_version_id=agent_version_id,
            driver_id=driver_id,
            customer_id=customer_id,
            shipment_id=shipment_id,
            retention_expires_at=_to_utc(retention_expires_at),
        )
        self._session.add(conv)
        await self._session.commit()
        await self._session.refresh(conv)
        return conv

    async def create_call_session(
        self,
        *,
        conversation: Conversation,
        session_reference: str,
        call_direction: str = "INBOUND",
        selected_language: str = "en-IN",
        recording_enabled: bool = False,
        transcript_storage_enabled: bool = True,
    ) -> CallSession:
        sess = CallSession(
            organization_id=conversation.organization_id,
            conversation_id=conversation.id,
            session_reference=session_reference,
            call_direction=call_direction,
            call_channel=conversation.conversation_channel,
            call_status=CallStatus.CONNECTED.value,
            connected_at=_utc_now(),
            selected_language=selected_language,
            # Recording remains strictly disabled unless explicitly authorized
            recording_enabled=recording_enabled,
            transcript_storage_enabled=transcript_storage_enabled,
        )
        self._session.add(sess)
        await self._session.commit()
        await self._session.refresh(sess)
        return sess

    async def complete_call_session(
        self,
        *,
        session_id: uuid.UUID,
        status: CallStatus = CallStatus.COMPLETED,
        disconnect_reason: str | None = None,
    ) -> CallSession:
        sess = (
            await self._session.execute(select(CallSession).where(CallSession.id == session_id))
        ).scalar_one_or_none()
        if sess is None:
            raise AppAPIError(status_code=404, code="CALL_NOT_FOUND", message="Call not found.")
        if sess.call_status in {
            CallStatus.COMPLETED.value,
            CallStatus.FAILED.value,
            CallStatus.CANCELLED.value,
        }:
            raise AppAPIError(
                status_code=409,
                code="CALL_ALREADY_ENDED",
                message=f"Call session already ended with status {sess.call_status}.",
            )
        now = _utc_now()
        sess.call_status = status.value
        sess.ended_at = now
        sess.disconnect_reason = disconnect_reason
        if sess.connected_at is not None and status == CallStatus.COMPLETED:
            conn_utc = _to_utc(sess.connected_at)
            assert conn_utc is not None
            sess.duration_ms = max(0, round((now - conn_utc).total_seconds() * 1000))
        await self._session.commit()
        await self._session.refresh(sess)
        return sess

    async def append_message(
        self,
        *,
        conversation: Conversation,
        call_session_id: uuid.UUID | None,
        sequence_number: int,
        message_role: str,
        content: str,
        language_code: str = "en-IN",
        message_type: str = "TEXT",
        delivery_status: str = "GENERATED",
        interrupted: bool = False,
        turn_id: str | None = None,
    ) -> ConversationMessage:
        msg = ConversationMessage(
            organization_id=conversation.organization_id,
            conversation_id=conversation.id,
            call_session_id=call_session_id,
            turn_id=turn_id,
            sequence_number=sequence_number,
            message_role=message_role,
            message_type=message_type,
            content=content,
            language_code=language_code,
            delivery_status=delivery_status,
            interrupted=interrupted,
        )
        self._session.add(msg)
        await self._session.commit()
        await self._session.refresh(msg)
        return msg

    async def record_final_transcript(
        self,
        *,
        conversation: Conversation,
        call_session: CallSession,
        transcript_text: str,
        language_code: str,
        provider_event_id: str | None = None,
        detected_language: str | None = None,
        confidence: float | None = None,
        turn_id: str | None = None,
        stt_model: str = "scribe_v3",
    ) -> Transcript | None:
        if not call_session.transcript_storage_enabled:
            return None
        t = Transcript(
            organization_id=conversation.organization_id,
            conversation_id=conversation.id,
            call_session_id=call_session.id,
            turn_id=turn_id,
            provider_event_id=provider_event_id,
            transcript_text=transcript_text,
            language_code=language_code,
            detected_language=detected_language,
            confidence=confidence,
            stt_provider="elevenlabs",
            stt_model=stt_model,
            transcription_status="FINAL",
        )
        self._session.add(t)
        try:
            await self._session.commit()
            await self._session.refresh(t)
            return t
        except IntegrityError as exc:
            await self._session.rollback()
            raise AppAPIError(
                status_code=409,
                code="DUPLICATE_TRANSCRIPT",
                message="Final transcript event already persisted.",
            ) from exc

    async def record_call_event(
        self,
        *,
        conversation: Conversation,
        call_session_id: uuid.UUID,
        event_type: str,
        event_sequence: int,
        idempotency_key: str | None = None,
        turn_id: str | None = None,
        safe_metadata: dict | None = None,
    ) -> CallEvent:
        evt = CallEvent(
            organization_id=conversation.organization_id,
            conversation_id=conversation.id,
            call_session_id=call_session_id,
            turn_id=turn_id,
            event_type=event_type,
            event_sequence=event_sequence,
            idempotency_key=idempotency_key,
            safe_metadata=safe_metadata or {},
        )
        self._session.add(evt)
        try:
            await self._session.commit()
            await self._session.refresh(evt)
            return evt
        except IntegrityError as exc:
            await self._session.rollback()
            raise AppAPIError(
                status_code=409,
                code="DUPLICATE_CALL_EVENT",
                message="Duplicate call event ignored.",
            ) from exc

    async def record_metric(
        self,
        *,
        conversation: Conversation,
        call_session_id: uuid.UUID | None,
        metric_name: str,
        metric_value: float | None,
        metric_unit: str = "ms",
        provider: str | None = None,
        model: str | None = None,
        turn_id: str | None = None,
    ) -> CallMetric:
        metric = CallMetric(
            organization_id=conversation.organization_id,
            conversation_id=conversation.id,
            call_session_id=call_session_id,
            turn_id=turn_id,
            metric_name=metric_name,
            metric_value=metric_value,
            metric_unit=metric_unit,
            provider=provider,
            model=model,
        )
        self._session.add(metric)
        await self._session.commit()
        await self._session.refresh(metric)
        return metric

    async def save_validated_summary(
        self,
        *,
        conversation: Conversation,
        payload: StructuredSummaryPayload,
        summary_language: str = "en-IN",
        model_identifier: str | None = None,
    ) -> ConversationSummary:
        max_ver = int(
            (
                await self._session.execute(
                    select(func.coalesce(func.max(ConversationSummary.summary_version), 0)).where(
                        ConversationSummary.conversation_id == conversation.id
                    )
                )
            ).scalar_one()
            or 0
        )
        summary = ConversationSummary(
            organization_id=conversation.organization_id,
            conversation_id=conversation.id,
            summary_version=max_ver + 1,
            generation_status="COMPLETED",
            summary_text=payload.summary,
            structured_payload=payload.model_dump(),
            summary_language=summary_language,
            model_identifier=model_identifier,
        )
        self._session.add(summary)
        await self._session.commit()
        await self._session.refresh(summary)
        return summary

    async def upsert_outcome(
        self,
        *,
        organization_id: uuid.UUID,
        call_session_id: uuid.UUID,
        payload: OutcomeUpdateRequest,
        actor_user_id: uuid.UUID,
    ) -> CallOutcome:
        sess = (
            await self._session.execute(
                select(CallSession).where(
                    CallSession.id == call_session_id,
                    CallSession.organization_id == organization_id,
                )
            )
        ).scalar_one_or_none()
        if sess is None:
            raise AppAPIError(status_code=404, code="CALL_NOT_FOUND", message="Call not found.")
        outcome = (
            await self._session.execute(
                select(CallOutcome).where(CallOutcome.call_session_id == call_session_id)
            )
        ).scalar_one_or_none()
        if outcome is None:
            outcome = CallOutcome(
                organization_id=organization_id,
                conversation_id=sess.conversation_id,
                call_session_id=call_session_id,
                outcome_type=payload.outcome_type,
                resolution_status=payload.resolution_status,
                classification_source="HUMAN_REVIEW",
                escalation_required=payload.escalation_required,
                follow_up_required=payload.follow_up_required,
                outcome_description=payload.outcome_description,
                confirmed_by=actor_user_id,
            )
            self._session.add(outcome)
        else:
            outcome.outcome_type = payload.outcome_type
            outcome.resolution_status = payload.resolution_status
            outcome.classification_source = "HUMAN_REVIEW"
            outcome.escalation_required = payload.escalation_required
            outcome.follow_up_required = payload.follow_up_required
            outcome.outcome_description = payload.outcome_description
            outcome.confirmed_by = actor_user_id
            outcome.updated_at = _utc_now()
        await self._session.commit()
        await self._session.refresh(outcome)
        return outcome

    async def find_expired_conversations(
        self,
        *,
        organization_id: uuid.UUID,
        now: datetime | None = None,
    ) -> list[Conversation]:
        """Dry-run retention helper identifying expired conversations safely."""
        ref = _to_utc(now) or _utc_now()
        rows = (
            (
                await self._session.execute(
                    select(Conversation).where(
                        Conversation.organization_id == organization_id,
                        Conversation.retention_expires_at.is_not(None),
                        Conversation.retention_expires_at <= ref,
                        Conversation.deleted_at.is_(None),
                    )
                )
            )
            .scalars()
            .all()
        )
        return list(rows)

    async def compute_call_analytics(
        self,
        *,
        organization_id: uuid.UUID,
    ) -> CallAnalyticsResponse:
        """Compute production-only analytics excluding PUBLIC_DEMO & INTERNAL_TEST."""
        convs = list(
            (
                await self._session.execute(
                    select(Conversation).where(
                        Conversation.organization_id == organization_id,
                        Conversation.execution_mode == ExecutionMode.PRODUCTION.value,
                        Conversation.deleted_at.is_(None),
                    )
                )
            )
            .scalars()
            .all()
        )
        conv_ids = [c.id for c in convs]
        if not conv_ids:
            return CallAnalyticsResponse(
                total_calls=0,
                connected_calls=0,
                completed_calls=0,
                failed_calls=0,
                disconnected_calls=0,
                response_latency=LatencySummary(sample_count=0),
            )

        sessions = list(
            (
                await self._session.execute(
                    select(CallSession).where(
                        CallSession.organization_id == organization_id,
                        CallSession.conversation_id.in_(conv_ids),
                    )
                )
            )
            .scalars()
            .all()
        )
        outcomes = list(
            (
                await self._session.execute(
                    select(CallOutcome).where(
                        CallOutcome.organization_id == organization_id,
                        CallOutcome.conversation_id.in_(conv_ids),
                    )
                )
            )
            .scalars()
            .all()
        )
        lat_values = sorted(
            float(v)
            for v in (
                await self._session.execute(
                    select(CallMetric.metric_value).where(
                        CallMetric.organization_id == organization_id,
                        CallMetric.conversation_id.in_(conv_ids),
                        CallMetric.metric_name == "end_of_speech_to_first_audio",
                        CallMetric.metric_value.is_not(None),
                    )
                )
            )
            .scalars()
            .all()
        )

        durations = [s.duration_ms for s in sessions if s.duration_ms is not None]
        avg_dur = round(sum(durations) / len(durations), 1) if durations else None

        lang_dist: dict[str, int] = {}
        for c in convs:
            lang_dist[c.primary_language] = lang_dist.get(c.primary_language, 0) + 1

        out_dist: dict[str, int] = {}
        resolved_ai = 0
        escalated = 0
        for o in outcomes:
            out_dist[o.outcome_type] = out_dist.get(o.outcome_type, 0) + 1
            if o.outcome_type == "RESOLVED_BY_AI":
                resolved_ai += 1
            if o.escalation_required:
                escalated += 1

        denom = len(outcomes)
        ai_rate = round((resolved_ai / denom) * 100, 1) if denom > 0 else None
        esc_rate = round((escalated / denom) * 100, 1) if denom > 0 else None

        if lat_values:
            p95_idx = min(len(lat_values) - 1, max(0, math.ceil(0.95 * len(lat_values)) - 1))
            lat_summary = LatencySummary(
                sample_count=len(lat_values),
                average_ms=round(sum(lat_values) / len(lat_values), 1),
                median_ms=round(statistics.median(lat_values), 1),
                p95_ms=round(lat_values[p95_idx], 1),
            )
        else:
            lat_summary = LatencySummary(sample_count=0)

        return CallAnalyticsResponse(
            total_calls=len(sessions),
            connected_calls=sum(1 for s in sessions if s.connected_at is not None),
            completed_calls=sum(1 for s in sessions if s.call_status == CallStatus.COMPLETED.value),
            failed_calls=sum(1 for s in sessions if s.call_status == CallStatus.FAILED.value),
            disconnected_calls=sum(
                1 for s in sessions if s.call_status == CallStatus.DISCONNECTED.value
            ),
            average_call_duration_ms=avg_dur,
            ai_resolution_rate=ai_rate,
            human_escalation_rate=esc_rate,
            language_distribution=lang_dist,
            outcome_distribution=out_dist,
            response_latency=lat_summary,
        )
