"""Isolated temporary demo session storage, IP hourly throttles & token security.

LIMITATION: Public demo state, IP hourly counters, daily limits, audio/character budgets,
and conversation histories reside exclusively in single-process Python memory. Running more than
one Uvicorn worker causes per-process counter divergence unless an external store (e.g. Redis
+ PostgreSQL in Phase 2+) is added.
"""

import base64
import hashlib
import hmac
import json
import secrets
import threading
import time
from collections import deque
from dataclasses import dataclass
from datetime import UTC, datetime

from app.core.exceptions import (
    DemoBudgetExceededError,
    DemoCapacityError,
    DemoRateLimitError,
    DemoSessionExpiredError,
    DemoUnauthorizedError,
)


@dataclass
class DemoSessionRecord:
    """Isolated single-visitor public voice demonstration state."""

    session_id: str
    created_at_epoch: int
    expires_at_epoch: int
    created_monotonic: float
    expires_monotonic: float
    language_preference: str
    language_mode: str
    voice_profile: str
    origin: str
    client_host: str
    max_turns: int
    turn_count: int = 0
    audio_seconds_used: float = 0.0
    llm_prompt_tokens: int = 0
    llm_candidates_tokens: int = 0
    tts_characters_used: int = 0
    connection_state: str = "idle"
    transport_mode: str = "realtime"
    closed: bool = False

    def remaining_seconds(self, now_monotonic: float | None = None) -> int:
        now = now_monotonic if now_monotonic is not None else time.monotonic()
        return max(0, round(self.expires_monotonic - now))

    def is_expired(self, now_monotonic: float | None = None) -> bool:
        now = now_monotonic if now_monotonic is not None else time.monotonic()
        return self.closed or now >= self.expires_monotonic


class DemoSessionManagerStore:
    """Coordinates temporary public demo sessions, tokens, IP limits & daily budgets."""

    def __init__(
        self,
        *,
        secret_key: str = "",
        max_session_seconds: int = 120,
        max_turns: int = 6,
        max_concurrent_sessions: int = 1,
        max_sessions_per_ip_per_hour: int = 3,
        daily_session_limit: int = 20,
        token_ttl_seconds: int = 180,
        daily_audio_seconds_budget: int = 900,
        daily_character_budget: int = 3000,
    ) -> None:
        self._secret = secret_key.encode("utf-8") if secret_key.strip() else secrets.token_bytes(32)
        self._max_session_seconds = max_session_seconds
        self._max_turns = max_turns
        self._max_concurrent = max_concurrent_sessions
        self._max_per_ip_hour = max_sessions_per_ip_per_hour
        self._daily_session_limit = daily_session_limit
        self._token_ttl = token_ttl_seconds
        self._daily_audio_budget = float(daily_audio_seconds_budget)
        self._daily_char_budget = daily_character_budget

        self._lock = threading.Lock()
        self._sessions: dict[str, DemoSessionRecord] = {}
        self._active_ws_sessions: set[str] = set()
        self._revoked_tokens: set[str] = set()
        self._ip_hour_hits: dict[str, deque[float]] = {}

        self._budget_date = datetime.now(UTC).date()
        self._daily_sessions_count = 0
        self._daily_audio_seconds_used = 0.0
        self._daily_characters_used = 0

    def _rollover_day_locked(self) -> None:
        today = datetime.now(UTC).date()
        if today != self._budget_date:
            self._budget_date = today
            self._daily_sessions_count = 0
            self._daily_audio_seconds_used = 0.0
            self._daily_characters_used = 0

    def _prune_expired_locked(self, now_mono: float) -> None:
        expired_ids = [
            sid
            for sid, rec in self._sessions.items()
            if rec.closed
            and (now_mono - rec.created_monotonic) > max(600, self._max_session_seconds * 4)
        ]
        for sid in expired_ids:
            del self._sessions[sid]

    def create_session(
        self,
        *,
        language_preference: str,
        language_mode: str,
        voice_profile: str,
        origin: str,
        client_host: str,
    ) -> tuple[DemoSessionRecord, str]:
        """Enforce hourly IP limit, daily limit & concurrent cap before minting session + token."""
        now_mono = time.monotonic()
        now_epoch = int(time.time())
        hour_cutoff = now_mono - 3600.0

        with self._lock:
            self._rollover_day_locked()
            self._prune_expired_locked(now_mono)

            if self._daily_sessions_count >= self._daily_session_limit:
                raise DemoBudgetExceededError(
                    "Daily public voice demonstration limit has been reached. Please try tomorrow."
                )
            if (
                self._daily_audio_seconds_used >= self._daily_audio_budget
                or self._daily_characters_used >= self._daily_char_budget
            ):
                raise DemoBudgetExceededError(
                    "Daily public voice demonstration capacity budget is exhausted. "
                    "Please try tomorrow."
                )

            ip_hits = self._ip_hour_hits.setdefault(client_host, deque())
            while ip_hits and ip_hits[0] < hour_cutoff:
                ip_hits.popleft()
            if len(ip_hits) >= self._max_per_ip_hour:
                raise DemoRateLimitError(
                    "Hourly demonstration limit reached from your address. Please retry later."
                )

            active_open = [rec for rec in self._sessions.values() if not rec.is_expired(now_mono)]
            if (
                len(self._active_ws_sessions) >= self._max_concurrent
                or len(active_open) >= self._max_concurrent
            ):
                raise DemoCapacityError()

            session_id = f"demo_{secrets.token_urlsafe(18)}"
            token_lifetime = min(self._token_ttl, self._max_session_seconds + 30)
            record = DemoSessionRecord(
                session_id=session_id,
                created_at_epoch=now_epoch,
                expires_at_epoch=now_epoch + self._max_session_seconds,
                created_monotonic=now_mono,
                expires_monotonic=now_mono + self._max_session_seconds,
                language_preference=language_preference,
                language_mode=language_mode,
                voice_profile=voice_profile,
                origin=origin,
                client_host=client_host,
                max_turns=self._max_turns,
            )
            self._sessions[session_id] = record
            self._daily_sessions_count += 1
            ip_hits.append(now_mono)

            token = self._sign_token(
                session_id=session_id,
                origin=origin,
                client_host=client_host,
                exp_epoch=now_epoch + token_lifetime,
            )
            return record, token

    def _sign_token(
        self,
        *,
        session_id: str,
        origin: str,
        client_host: str,
        exp_epoch: int,
    ) -> str:
        payload = {
            "sid": session_id,
            "org": origin,
            "hst": client_host,
            "exp": exp_epoch,
            "jti": secrets.token_urlsafe(8),
            "scope": "public_demo",
        }
        body_b64 = base64.urlsafe_b64encode(
            json.dumps(payload, separators=(",", ":"), sort_keys=True).encode("utf-8")
        ).decode("ascii")
        sig = hmac.new(self._secret, body_b64.encode("ascii"), hashlib.sha256).hexdigest()
        return f"{body_b64}.{sig}"

    def verify_token_and_get_session(
        self,
        *,
        session_id: str,
        token: str,
        origin: str | None = None,
        allow_expired_read: bool = False,
    ) -> DemoSessionRecord:
        """Verify HMAC signature, scope, origin binding, expiration & session ownership."""
        if not token or "." not in token:
            raise DemoUnauthorizedError()

        body_b64, sig = token.split(".", 1)
        expected_sig = hmac.new(self._secret, body_b64.encode("ascii"), hashlib.sha256).hexdigest()
        if not hmac.compare_digest(sig, expected_sig):
            raise DemoUnauthorizedError()

        try:
            claims = json.loads(base64.urlsafe_b64decode(body_b64.encode("ascii")).decode("utf-8"))
        except Exception as exc:
            raise DemoUnauthorizedError() from exc

        if claims.get("scope") != "public_demo" or claims.get("sid") != session_id:
            raise DemoUnauthorizedError("Demo session token does not match requested session.")

        token_origin = str(claims.get("org", ""))
        if origin is not None and token_origin and token_origin != origin:
            raise DemoUnauthorizedError("Demo session token origin mismatch.")

        with self._lock:
            if token in self._revoked_tokens:
                raise DemoUnauthorizedError("Demo session token has been revoked.")

            record = self._sessions.get(session_id)
            if record is None:
                raise DemoUnauthorizedError("Public demo session not found.")

            now_epoch = time.time()
            exp_claim = int(claims.get("exp", 0))
            if not allow_expired_read and exp_claim < now_epoch:
                record.connection_state = "expired"
                raise DemoSessionExpiredError()

            if not allow_expired_read and record.is_expired():
                if not record.closed:
                    record.connection_state = "expired"
                raise DemoSessionExpiredError()

            return record

    def reserve_turn_slot(self, session_id: str) -> DemoSessionRecord:
        """Ensure session is unexpired and within DEMO_MAX_TURNS before invoking LLM/STT."""
        with self._lock:
            record = self._sessions.get(session_id)
            if record is None:
                raise DemoUnauthorizedError("Public demo session not found.")
            if record.closed:
                raise DemoSessionExpiredError("This public demo session has already ended.")
            if record.is_expired():
                record.connection_state = "expired"
                raise DemoSessionExpiredError()
            if record.turn_count >= record.max_turns:
                raise DemoBudgetExceededError(
                    f"Reached maximum {record.max_turns} turns for this public demo session."
                )
            return record

    def record_turn_usage(
        self,
        session_id: str,
        *,
        prompt_tokens: int = 0,
        candidates_tokens: int = 0,
        tts_chars: int = 0,
        audio_seconds: float = 0.0,
        transport_mode: str | None = None,
        language_preference: str | None = None,
        language_mode: str | None = None,
    ) -> DemoSessionRecord | None:
        """Update session counters cleanly after a completed or partial turn."""
        with self._lock:
            record = self._sessions.get(session_id)
            if record is None:
                return None
            self._rollover_day_locked()
            record.turn_count += 1
            record.llm_prompt_tokens += max(0, prompt_tokens)
            record.llm_candidates_tokens += max(0, candidates_tokens)
            record.tts_characters_used += max(0, tts_chars)
            record.audio_seconds_used = round(
                record.audio_seconds_used + max(0.0, audio_seconds), 2
            )
            self._daily_characters_used += max(0, tts_chars)
            self._daily_audio_seconds_used = round(
                self._daily_audio_seconds_used + max(0.0, audio_seconds), 2
            )
            if transport_mode:
                record.transport_mode = transport_mode
            if language_preference:
                record.language_preference = language_preference
            if language_mode:
                record.language_mode = language_mode
            return record

    def add_streamed_audio_seconds(self, session_id: str, delta_seconds: float) -> None:
        with self._lock:
            self._rollover_day_locked()
            record = self._sessions.get(session_id)
            if record is not None:
                added = max(0.0, delta_seconds)
                record.audio_seconds_used = round(record.audio_seconds_used + added, 2)
                self._daily_audio_seconds_used = round(self._daily_audio_seconds_used + added, 2)

    def update_state(self, session_id: str, state: str) -> None:
        with self._lock:
            record = self._sessions.get(session_id)
            if record is not None and not record.closed:
                record.connection_state = state

    def acquire_ws_slot(self, session_id: str) -> None:
        with self._lock:
            if len(self._active_ws_sessions) >= self._max_concurrent:
                raise DemoCapacityError()
            self._active_ws_sessions.add(session_id)

    def release_ws_slot(self, session_id: str) -> None:
        with self._lock:
            self._active_ws_sessions.discard(session_id)

    def close_session(self, session_id: str, *, token: str | None = None) -> bool:
        """Terminate session, revoke its token cleanly, and free concurrency slot."""
        with self._lock:
            if token:
                self._revoked_tokens.add(token)
            self._active_ws_sessions.discard(session_id)
            record = self._sessions.get(session_id)
            if record is None:
                return False
            already_closed = record.closed
            record.closed = True
            record.connection_state = "ended"
            return not already_closed

    def status_snapshot(self) -> dict[str, int]:
        with self._lock:
            self._rollover_day_locked()
            now_mono = time.monotonic()
            active_non_expired = sum(
                1 for rec in self._sessions.values() if not rec.is_expired(now_mono)
            )
            return {
                "active_sessions": max(len(self._active_ws_sessions), active_non_expired),
                "max_concurrent_sessions": self._max_concurrent,
                "daily_sessions_used": self._daily_sessions_count,
                "daily_session_limit": self._daily_session_limit,
                "daily_audio_seconds_used": round(self._daily_audio_seconds_used),
                "daily_audio_seconds_budget": round(self._daily_audio_budget),
                "daily_characters_used": self._daily_characters_used,
                "daily_character_budget": self._daily_char_budget,
            }
