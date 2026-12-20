"""Server-side real-time session tokens, concurrency limits & daily budget safeguards.

LIMITATION: Usage counters, sliding-window rate limits, and session tokens track state
within single-process Python memory using monotonic/UTC clocks. Counters reset on process
restart and are not synchronized across multiple Uvicorn workers or database ledgers.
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
    RateLimitExceededError,
    RealtimeBudgetExceededError,
    RealtimeCapacityError,
    RealtimeUnauthorizedError,
)


@dataclass(frozen=True)
class VerifiedRealtimeToken:
    """Validated claims parsed from an HMAC-signed short-lived session token."""

    realtime_session_id: str
    origin: str
    client_host: str
    expires_at: int


class RealtimeUsageLimiter:
    """Enforces concurrency, per-client rate caps, short-lived tokens, and daily budgets."""

    def __init__(
        self,
        *,
        secret_key: str = "",
        max_concurrent_sessions: int = 1,
        rate_limit_connections: int = 10,
        rate_window_seconds: int = 60,
        daily_audio_seconds_budget: int = 1800,
        daily_character_budget: int = 4000,
    ) -> None:
        self._secret = secret_key.encode("utf-8") if secret_key.strip() else secrets.token_bytes(32)
        self._max_concurrent = max_concurrent_sessions
        self._rate_limit = rate_limit_connections
        self._rate_window = rate_window_seconds
        self._daily_audio_budget = float(daily_audio_seconds_budget)
        self._daily_char_budget = daily_character_budget

        self._lock = threading.Lock()
        self._active_sessions: set[str] = set()
        self._hits: dict[str, deque[float]] = {}
        self._used_tokens: dict[str, float] = {}

        self._budget_date = datetime.now(UTC).date()
        self._audio_seconds_used: float = 0.0
        self._characters_used: int = 0

    def _rollover_day_locked(self) -> None:
        today = datetime.now(UTC).date()
        if today != self._budget_date:
            self._budget_date = today
            self._audio_seconds_used = 0.0
            self._characters_used = 0

    def _prune_expired_tokens_locked(self, now_epoch: float) -> None:
        stale = [tok for tok, exp in self._used_tokens.items() if exp < now_epoch]
        for tok in stale:
            del self._used_tokens[tok]

    def check_connection_rate(self, client_host: str) -> None:
        """Enforce sliding-window connection rate per client IP."""
        now = time.monotonic()
        cutoff = now - self._rate_window
        with self._lock:
            bucket = self._hits.setdefault(client_host, deque())
            while bucket and bucket[0] < cutoff:
                bucket.popleft()
            if len(bucket) >= self._rate_limit:
                raise RateLimitExceededError(
                    "Too many real-time connection attempts. Please retry shortly."
                )
            bucket.append(now)

    def ensure_capacity_and_budgets(self) -> None:
        """Verify global concurrency cap and remaining daily audio/character budgets."""
        with self._lock:
            self._rollover_day_locked()
            if len(self._active_sessions) >= self._max_concurrent:
                raise RealtimeCapacityError()
            if self._audio_seconds_used >= self._daily_audio_budget:
                raise RealtimeBudgetExceededError(
                    "Daily real-time streamed audio budget has been reached."
                )
            if self._characters_used >= self._daily_char_budget:
                raise RealtimeBudgetExceededError(
                    "Daily real-time TTS character budget has been reached."
                )

    def mint_session_token(
        self,
        *,
        realtime_session_id: str,
        origin: str,
        client_host: str,
        ttl_seconds: int = 120,
    ) -> str:
        """Mint single-use HMAC-SHA256 token authorizing a WebSocket handshake."""
        self.check_connection_rate(client_host)
        self.ensure_capacity_and_budgets()

        payload = {
            "sid": realtime_session_id,
            "org": origin,
            "hst": client_host,
            "exp": int(time.time()) + ttl_seconds,
            "jti": secrets.token_urlsafe(8),
        }
        body_b64 = base64.urlsafe_b64encode(
            json.dumps(payload, separators=(",", ":"), sort_keys=True).encode("utf-8")
        ).decode("ascii")
        sig = hmac.new(self._secret, body_b64.encode("ascii"), hashlib.sha256).hexdigest()
        return f"{body_b64}.{sig}"

    def verify_and_consume_token(
        self,
        *,
        token: str,
        origin: str,
        consume: bool = True,
    ) -> VerifiedRealtimeToken:
        """Verify signature, expiration, origin binding, and single-use replay guard."""
        if not token or "." not in token:
            raise RealtimeUnauthorizedError()

        body_b64, sig = token.split(".", 1)
        expected_sig = hmac.new(self._secret, body_b64.encode("ascii"), hashlib.sha256).hexdigest()
        if not hmac.compare_digest(sig, expected_sig):
            raise RealtimeUnauthorizedError()

        try:
            raw = base64.urlsafe_b64decode(body_b64.encode("ascii"))
            claims = json.loads(raw.decode("utf-8"))
        except Exception as exc:
            raise RealtimeUnauthorizedError() from exc

        now_epoch = time.time()
        exp = int(claims.get("exp", 0))
        if exp < now_epoch:
            raise RealtimeUnauthorizedError("Real-time session token has expired.")

        token_origin = str(claims.get("org", ""))
        if token_origin and origin and token_origin != origin:
            raise RealtimeUnauthorizedError("Token origin mismatch.")

        sid = str(claims.get("sid", ""))
        if not sid:
            raise RealtimeUnauthorizedError()

        if consume:
            with self._lock:
                self._prune_expired_tokens_locked(now_epoch)
                if token in self._used_tokens:
                    raise RealtimeUnauthorizedError("Session token was already consumed.")
                self._used_tokens[token] = float(exp)

        return VerifiedRealtimeToken(
            realtime_session_id=sid,
            origin=token_origin,
            client_host=str(claims.get("hst", "unknown")),
            expires_at=exp,
        )

    def acquire_session_slot(self, session_id: str) -> None:
        """Reserve an active concurrent realtime session slot or fail deterministically."""
        with self._lock:
            self._rollover_day_locked()
            if len(self._active_sessions) >= self._max_concurrent:
                raise RealtimeCapacityError()
            if self._audio_seconds_used >= self._daily_audio_budget:
                raise RealtimeBudgetExceededError(
                    "Daily real-time streamed audio budget has been reached."
                )
            self._active_sessions.add(session_id)

    def release_session_slot(self, session_id: str) -> None:
        """Release active concurrent session slot safely on cleanup."""
        with self._lock:
            self._active_sessions.discard(session_id)

    def reserve_streamed_audio(self, duration_seconds: float) -> float:
        """Account for ALL audio transmitted upstream (including silence frames)."""
        with self._lock:
            self._rollover_day_locked()
            if self._audio_seconds_used + duration_seconds > self._daily_audio_budget:
                raise RealtimeBudgetExceededError(
                    "Daily real-time streamed audio budget has been reached."
                )
            self._audio_seconds_used += duration_seconds
            return round(self._audio_seconds_used, 2)

    def reserve_tts_characters(self, char_count: int) -> int:
        """Reserve daily TTS character allowance before starting ElevenLabs stream."""
        chars = max(1, char_count)
        with self._lock:
            self._rollover_day_locked()
            if self._characters_used + chars > self._daily_char_budget:
                raise RealtimeBudgetExceededError(
                    "Daily real-time TTS character budget has been reached."
                )
            self._characters_used += chars
            return self._characters_used

    def snapshot(self) -> dict[str, int]:
        """Return safe current capacity and daily consumption snapshot."""
        with self._lock:
            self._rollover_day_locked()
            return {
                "active_sessions": len(self._active_sessions),
                "max_concurrent_sessions": self._max_concurrent,
                "daily_audio_seconds_used": round(self._audio_seconds_used),
                "daily_audio_seconds_budget": round(self._daily_audio_budget),
                "daily_characters_used": self._characters_used,
                "daily_character_budget": self._daily_char_budget,
            }
