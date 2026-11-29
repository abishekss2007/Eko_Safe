"""Async wrapper around the google-genai SDK with schema-locked JSON output.

Gemini models are retired and renamed often (``gemini-2.5-flash`` now answers 404 "no longer
available to new users"), and busy models answer 503. So the wrapper walks a chain of models:
the configured one first, then the fallbacks. A model that answers 404 is skipped for the rest
of the process; one that is busy is retried on the next call. The last outcome is kept (without
the key) so ``/api/health`` can say why AI text is or is not being used.
"""

import asyncio
import logging
import time
from dataclasses import dataclass
from typing import Any, Protocol

from pydantic import BaseModel

from app.config import Settings
from app.json_types import JsonObject

logger = logging.getLogger("ekosafe.gemini")

# HTTP codes worth trying the next model for: retired/unknown model, busy, rate limited, server error.
_NEXT_MODEL_CODES = frozenset({404, 429, 500, 503, 504})
_GONE_CODES = frozenset({404})
RETRY_PAUSE_S = 1.0


class NarrativeModel(Protocol):
    """Anything that can turn prompts into a validated Pydantic object."""

    @property
    def model_name(self) -> str:
        """Name of the model this client uses first."""

    async def generate[T: BaseModel](self, system: str, prompt: str, schema: type[T]) -> T:
        """Return structured output that validates against schema."""


@dataclass
class GeminiStatus:
    """What the last call did, safe to show publicly (no key, no prompt)."""

    last_ok_model: str | None = None
    last_ok_at: float | None = None
    last_error: str | None = None
    last_error_at: float | None = None

    def to_json(self) -> JsonObject:
        """Return the status as JSON for /api/health."""
        return {
            "last_ok_model": self.last_ok_model,
            "last_ok_at": self.last_ok_at,
            "last_error": self.last_error,
            "last_error_at": self.last_error_at,
        }


def error_code(exc: BaseException) -> int | None:
    """The HTTP status of a google-genai APIError, if it is one."""
    code = getattr(exc, "code", None)
    return code if isinstance(code, int) else None


def describe_error(exc: BaseException) -> str:
    """A short, key-free description such as '404 NOT_FOUND: This model ... is no longer available'."""
    code = error_code(exc)
    status = getattr(exc, "status", None)
    message = getattr(exc, "message", None) or str(exc) or type(exc).__name__
    head = " ".join(str(p) for p in (code, status) if p)
    text = f"{head}: {message}" if head else f"{type(exc).__name__}: {message}"
    return text.replace("\n", " ")[:240]


class GeminiNarrativeModel:
    """Calls Gemini with `response_schema` so the reply always parses into `schema`."""

    def __init__(self, settings: Settings) -> None:
        from google import genai  # imported lazily: the app runs without the key

        if settings.gemini_api_key is None or not settings.gemini_api_key.get_secret_value().strip():
            raise ValueError("GEMINI_API_KEY is not configured")
        from google.genai import types

        # v1beta: the SDK's default v1 does not serve the "-latest" aliases or Gemini 3 previews.
        self._client = genai.Client(
            api_key=settings.gemini_api_key.get_secret_value().strip(),
            http_options=types.HttpOptions(api_version="v1beta"),
        )
        self._settings = settings
        self._models = settings.gemini_models
        self._gone: set[str] = set()
        self._no_thinking: set[str] = set()
        self.status = GeminiStatus()

    @property
    def model_name(self) -> str:
        """The model the next call will try first."""
        return next((m for m in self._models if m not in self._gone), self._models[0])

    @property
    def models(self) -> tuple[str, ...]:
        """The model chain, tried in order."""
        return self._models

    def _config(self, system: str, schema: type[BaseModel], model: str) -> Any:
        from google.genai import types

        level = self._settings.gemini_thinking_level
        thinking = (
            types.ThinkingConfig(thinking_level=types.ThinkingLevel(level.upper()))
            if level and model not in self._no_thinking
            else None
        )
        return types.GenerateContentConfig(
            system_instruction=system,
            response_mime_type="application/json",
            response_schema=schema,
            temperature=self._settings.gemini_temperature,
            max_output_tokens=4096,
            thinking_config=thinking,
        )

    async def _call[T: BaseModel](self, model: str, system: str, prompt: str, schema: type[T]) -> T:
        response = await asyncio.wait_for(
            self._client.aio.models.generate_content(
                model=model, contents=prompt, config=self._config(system, schema, model)
            ),
            self._settings.gemini_timeout_s,
        )
        if isinstance(response.parsed, schema):
            return response.parsed
        return schema.model_validate_json(response.text or "")

    async def _try[T: BaseModel](self, model: str, system: str, prompt: str, schema: type[T]) -> T:
        try:
            return await self._call(model, system, prompt, schema)
        except Exception as exc:
            # Older models (2.x) reject thinking_level with 400: retry once without it.
            if error_code(exc) != 400 or model in self._no_thinking or not self._settings.gemini_thinking_level:
                raise
            self._no_thinking.add(model)
            return await self._call(model, system, prompt, schema)

    async def generate[T: BaseModel](self, system: str, prompt: str, schema: type[T]) -> T:
        """Try each model in the chain, twice, and return the first valid output."""
        last: BaseException | None = None
        # Two passes: a model that was busy a second ago often answers on the next try.
        for attempt in range(2):
            if attempt:
                await asyncio.sleep(RETRY_PAUSE_S)
            for model in [m for m in self._models if m not in self._gone]:
                try:
                    result = await self._try(model, system, prompt, schema)
                except Exception as exc:  # SDK, network, timeout or schema errors: try the next model
                    last = exc
                    code = error_code(exc)
                    self._record_error(model, exc)
                    if code in _GONE_CODES:
                        self._gone.add(model)
                    if code in _NEXT_MODEL_CODES or isinstance(exc, TimeoutError):
                        continue
                    raise
                self.status.last_ok_model = model
                self.status.last_ok_at = time.time()
                return result
        if last is None:  # every model was retired: forget that and let the next call try again
            self._gone.clear()
            raise RuntimeError("no Gemini model is available; check GEMINI_MODEL")
        raise last

    def _record_error(self, model: str, exc: BaseException) -> None:
        text = f"{model}: {describe_error(exc)}"
        self.status.last_error = text
        self.status.last_error_at = time.time()
        logger.warning("Gemini call failed, %s", text)


def build_narrative_model(settings: Settings) -> NarrativeModel | None:
    """None when no key is configured, so callers use the rule-based narrative."""
    return GeminiNarrativeModel(settings) if settings.gemini_enabled else None
