"""Abuse limits that do not depend on the caller's IP address.

Per-IP limits (slowapi, `security.py`) stop casual floods, but an IP address can be spoofed or
rotated. These guards key on things a caller cannot change: the account being attacked, or the
whole server. They are in-process, which is correct for the single instance this app runs on.
"""

import time
from collections import deque
from collections.abc import Callable


class SlidingWindow:
    """At most `limit` events per `window_s` seconds for each key."""

    def __init__(self, limit: int, window_s: float, clock: Callable[[], float] = time.monotonic) -> None:
        self._limit = limit
        self._window = window_s
        self._clock = clock
        self._events: dict[str, deque[float]] = {}

    def _recent(self, key: str) -> deque[float]:
        events = self._events.get(key)
        if events is None:
            return deque()
        cutoff = self._clock() - self._window
        while events and events[0] <= cutoff:
            events.popleft()
        if not events:
            del self._events[key]
        return events

    def full(self, key: str = "") -> bool:
        """True when `key` has used its whole allowance for now."""
        return len(self._recent(key)) >= self._limit

    def hit(self, key: str = "") -> None:
        """Record one event for key."""
        self._recent(key)
        self._events.setdefault(key, deque()).append(self._clock())
        if len(self._events) > 10_000:  # bound memory under a flood of distinct keys
            for stale in [k for k in self._events if not self._recent(k)]:
                self._events.pop(stale, None)

    def take(self, key: str = "") -> bool:
        """Record an event if there is room; False when the allowance is used up."""
        if self.full(key):
            return False
        self.hit(key)
        return True

    def clear(self, key: str) -> None:
        """Forget every event for key."""
        self._events.pop(key, None)


class LoginGuard:
    """Locks an e-mail address after repeated wrong passwords, whatever IP they come from.

    The shared demo account is exempt: its password is public, and locking it would only let
    one visitor shut everyone else out.
    """

    def __init__(self, max_failures: int, lockout_s: float, exempt: frozenset[str] = frozenset()) -> None:
        self._failures = SlidingWindow(max_failures, lockout_s)
        self._exempt = exempt

    def locked(self, email: str) -> bool:
        """True while this email is locked out after too many failures."""
        return email not in self._exempt and self._failures.full(email)

    def failed(self, email: str) -> None:
        """Record a failed login for this email."""
        if email not in self._exempt:
            self._failures.hit(email)

    def succeeded(self, email: str) -> None:
        """Reset the failure count after a successful login."""
        self._failures.clear(email)
