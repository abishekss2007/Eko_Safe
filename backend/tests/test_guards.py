"""Abuse limits that do not trust the caller's IP address."""

import asyncio
import threading
import time
from typing import Any

import pytest
from pydantic import BaseModel

from app.services import auth_service
from app.services.auth_service import AuthService
from app.services.database import open_database
from app.services.guards import LoginGuard, SlidingWindow
from app.services.narrator import Narrator
from tests.helpers import FakeModel, api_client, make_settings

ACCOUNT: dict[str, Any] = {"name": "Ravi", "email": "ravi@example.com", "password": "clean-air-2026"}


def test_sliding_window_forgets_old_events() -> None:
    now = [0.0]
    window = SlidingWindow(2, 60, clock=lambda: now[0])
    assert window.take("a") and window.take("a")
    assert not window.take("a")
    assert window.take("b"), "keys are independent"
    now[0] = 61
    assert window.take("a")


def test_login_guard_locks_one_email_and_spares_the_demo() -> None:
    guard = LoginGuard(2, 60, exempt=frozenset({"demo@x.app"}))
    for _ in range(2):
        guard.failed("victim@x.app")
        guard.failed("demo@x.app")
    assert guard.locked("victim@x.app")
    assert not guard.locked("demo@x.app")
    assert not guard.locked("other@x.app")
    guard.succeeded("victim@x.app")
    assert not guard.locked("victim@x.app")


async def test_wrong_passwords_lock_the_account_from_any_ip() -> None:
    settings = make_settings(login_max_failures=3)
    async with api_client(settings=settings) as client:
        await client.post("/api/auth/signup", json=ACCOUNT)
        client.cookies.clear()
        wrong = {"email": ACCOUNT["email"], "password": "guess-guess-1"}
        codes = [
            (await client.post("/api/auth/login", json=wrong, headers={"X-Forwarded-For": f"10.0.0.{i}"})).status_code
            for i in range(4)
        ]
        right = await client.post("/api/auth/login", json={"email": ACCOUNT["email"], "password": ACCOUNT["password"]})
        other = await client.post("/api/auth/login", json={"email": "someone@example.com", "password": "x"})
    assert codes == [401, 401, 401, 429]
    assert right.status_code == 429, "even the right password waits out the lockout"
    assert other.status_code == 401, "other accounts are unaffected"


async def test_signups_have_a_server_wide_ceiling() -> None:
    async with api_client(settings=make_settings(signups_per_hour=1)) as client:
        first = await client.post("/api/auth/signup", json=ACCOUNT)
        second = await client.post("/api/auth/signup", json={**ACCOUNT, "email": "b@example.com"})
    assert (first.status_code, second.status_code) == (201, 429)


class Note(BaseModel):
    text: str


async def test_gemini_calls_have_a_server_wide_ceiling() -> None:
    model = FakeModel(reply=lambda _: Note(text="Stay in."))
    narrator = Narrator(model, make_settings(ai_calls_per_minute=1))
    assert await narrator.explain(Note, "sys", "first", verified={}) is not None
    assert await narrator.explain(Note, "sys", "second", verified={}) is None, "falls back to rules"
    assert await narrator.explain(Note, "sys", "first", verified={}) is not None, "cached answers stay free"
    assert len(model.prompts) == 1


async def test_password_hashing_runs_a_bounded_number_at_once(monkeypatch: pytest.MonkeyPatch) -> None:
    lock, active, peak = threading.Lock(), [0], [0]

    def slow_hash(_: str) -> str:
        with lock:
            active[0] += 1
            peak[0] = max(peak[0], active[0])
        time.sleep(0.05)
        with lock:
            active[0] -= 1
        return "scrypt$1$1$1$00$00"

    monkeypatch.setattr(auth_service, "hash_password", slow_hash)
    service = AuthService(await open_database(None, make_settings().database_path), 7, hash_concurrency=2)
    try:
        await asyncio.gather(*(service.signup("N", f"u{i}@example.com", "pw-pw-pw-1") for i in range(6)))
    finally:
        service.close()
    assert peak[0] == 2
