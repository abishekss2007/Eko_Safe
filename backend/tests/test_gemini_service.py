from types import SimpleNamespace
from typing import Any

import pytest
from pydantic import BaseModel

from app.services.gemini_service import GeminiNarrativeModel, build_narrative_model
from tests.helpers import make_settings


class Out(BaseModel):
    text: str


class FakeApiError(Exception):
    """Shaped like google.genai.errors.APIError (code, status, message)."""

    def __init__(self, code: int, status: str, message: str) -> None:
        super().__init__(message)
        self.code, self.status, self.message = code, status, message


class FakeModels:
    def __init__(self, response: Any, failures: dict[str, list[Exception]] | None = None) -> None:
        self.response = response
        self.failures = failures or {}
        self.kwargs: dict[str, Any] = {}
        self.calls: list[str] = []

    async def generate_content(self, **kwargs: Any) -> Any:
        self.kwargs = kwargs
        self.calls.append(kwargs["model"])
        queue = self.failures.get(kwargs["model"])
        if queue:
            raise queue.pop(0)
        return self.response


def model_with(
    response: Any, failures: dict[str, list[Exception]] | None = None, **overrides: Any
) -> tuple[GeminiNarrativeModel, FakeModels]:
    overrides.setdefault("gemini_fallback_models", "")
    model = GeminiNarrativeModel(make_settings(gemini_api_key="test-key", **overrides))
    fake = FakeModels(response, failures)
    model._client = SimpleNamespace(aio=SimpleNamespace(models=fake))  # type: ignore[assignment]
    return model, fake


def test_no_key_means_no_model() -> None:
    assert build_narrative_model(make_settings(gemini_api_key=None)) is None
    assert build_narrative_model(make_settings(gemini_api_key="  ")) is None
    assert isinstance(build_narrative_model(make_settings(gemini_api_key="k")), GeminiNarrativeModel)


def test_constructor_requires_key() -> None:
    with pytest.raises(ValueError, match="GEMINI_API_KEY"):
        GeminiNarrativeModel(make_settings(gemini_api_key=None))


async def test_generate_uses_schema_locked_json_config() -> None:
    model, fake = model_with(SimpleNamespace(parsed=Out(text="hi"), text=None), gemini_model="gemini-x")
    result = await model.generate("sys", "prompt", Out)
    assert result == Out(text="hi")
    config = fake.kwargs["config"]
    assert fake.kwargs["model"] == "gemini-x"
    assert config.response_mime_type == "application/json"
    assert config.response_schema is Out
    assert config.temperature == 0.3
    assert config.system_instruction == "sys"
    assert config.thinking_config.thinking_level.value == "LOW"
    assert model.status.last_ok_model == "gemini-x"


async def test_generate_parses_text_when_sdk_does_not() -> None:
    model, fake = model_with(SimpleNamespace(parsed=None, text='{"text": "ok"}'), gemini_thinking_level="")
    assert (await model.generate("s", "p", Out)).text == "ok"
    assert fake.kwargs["config"].thinking_config is None


OK = SimpleNamespace(parsed=Out(text="hi"), text=None)
GONE = "This model models/gemini-2.5-flash is no longer available to new users."


async def test_retired_model_falls_through_and_is_skipped_afterwards() -> None:
    model, fake = model_with(
        OK,
        {"gemini-2.5-flash": [FakeApiError(404, "NOT_FOUND", GONE)]},
        gemini_model="gemini-2.5-flash",
        gemini_fallback_models="gemini-next",
    )
    assert (await model.generate("s", "p", Out)).text == "hi"
    assert fake.calls == ["gemini-2.5-flash", "gemini-next"]
    assert model.status.last_ok_model == "gemini-next"
    assert model.status.last_error is not None and "404 NOT_FOUND" in model.status.last_error
    await model.generate("s", "p2", Out)
    assert fake.calls[-1] == "gemini-next" and fake.calls.count("gemini-2.5-flash") == 1
    assert model.model_name == "gemini-next"


async def test_busy_model_tries_the_next_then_retries(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr("app.services.gemini_service.RETRY_PAUSE_S", 0)
    busy = [FakeApiError(503, "UNAVAILABLE", "high demand")]
    model, fake = model_with(OK, {"a": list(busy), "b": list(busy)}, gemini_model="a", gemini_fallback_models="b")
    assert (await model.generate("s", "p", Out)).text == "hi"
    assert fake.calls == ["a", "b", "a"]


async def test_older_model_retries_without_thinking_level() -> None:
    model, fake = model_with(OK, {"old": [FakeApiError(400, "INVALID_ARGUMENT", "thinking_level")]}, gemini_model="old")
    assert (await model.generate("s", "p", Out)).text == "hi"
    assert fake.calls == ["old", "old"]
    assert fake.kwargs["config"].thinking_config is None


async def test_non_retryable_error_is_raised() -> None:
    model, _ = model_with(
        OK, {"m": [FakeApiError(403, "PERMISSION_DENIED", "key")]}, gemini_model="m", gemini_fallback_models="n"
    )
    with pytest.raises(FakeApiError):
        await model.generate("s", "p", Out)


def test_model_chain_is_deduplicated() -> None:
    settings = make_settings(gemini_model="x", gemini_fallback_models=" y, x ,,z")
    assert settings.gemini_models == ("x", "y", "z")
