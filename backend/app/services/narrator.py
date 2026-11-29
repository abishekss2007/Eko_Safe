"""Shared Gemini call path: cache, timeout, schema validation and grounding checks.

Every feature hands the narrator its verified data. If the model output contains a number that
is not in that data, mentions medicine doses, or fails a feature-specific check, the caller gets
``None`` and shows its deterministic rule-based text instead.
"""

import asyncio
import hashlib
import logging
from collections.abc import Callable
from typing import Any

from pydantic import BaseModel

from app.config import Settings
from app.services.cache import TTLCache
from app.services.gemini_service import NarrativeModel, describe_error
from app.services.grounding import allowed_numbers, mentions_dosing, ungrounded_numbers
from app.services.guards import SlidingWindow

logger = logging.getLogger(__name__)


def collect_texts(value: Any) -> list[str]:
    """Every string inside a (dumped) model, depth first."""
    if isinstance(value, BaseModel):
        return collect_texts(value.model_dump())
    if isinstance(value, str):
        return [value]
    if isinstance(value, dict):
        return [t for v in value.values() for t in collect_texts(v)]
    if isinstance(value, list | tuple):
        return [t for v in value for t in collect_texts(v)]
    return []


def grounding_problem(output: BaseModel, verified: Any) -> str | None:
    """Describe numbers in the output that are not in the verified data, or None."""
    texts = collect_texts(output)
    bad = ungrounded_numbers(texts, allowed_numbers(verified))
    if bad:
        return f"ungrounded numbers {bad[:5]}"
    if mentions_dosing(texts):
        return "dosing language"
    return None


REPAIR_NOTE = """
<correction>
Your previous answer was rejected: {problem}. Write it again following every rule. Use only
numbers that appear in <verified_data>, and leave a number out rather than guess it.
</correction>
""".strip()


class Narrator:
    """Gets Gemini output that is grounded in verified numbers, or None to use the rules."""

    def __init__(self, model: NarrativeModel | None, settings: Settings) -> None:
        self._model = model
        self._timeout = settings.gemini_total_timeout_s
        self._cache: TTLCache[str, BaseModel] = TTLCache(settings.ai_cache_ttl_s)
        # A server-wide ceiling on Gemini calls, so no flood of visitors (or of faked IP addresses)
        # can run through the API quota or bill. Over it, callers get the rules-based text.
        self._budget = SlidingWindow(settings.ai_calls_per_minute, 60)
        self.rejected: str | None = None

    @property
    def enabled(self) -> bool:
        """True when a model is configured."""
        return self._model is not None

    @property
    def model(self) -> NarrativeModel | None:
        """The configured model, if any."""
        return self._model

    async def _generate[T: BaseModel](self, schema: type[T], system: str, prompt: str) -> T | None:
        if self._model is None:
            return None
        if not self._budget.take():
            logger.warning("Gemini budget used up for this minute; using rules text (%s)", schema.__name__)
            return None
        try:
            return await asyncio.wait_for(self._model.generate(system, prompt, schema), self._timeout)
        except Exception as exc:  # noqa: BLE001 - timeouts, SDK, network or schema errors
            logger.warning("Gemini fallback (%s): %s", schema.__name__, describe_error(exc))
            return None

    async def explain[T: BaseModel](
        self,
        schema: type[T],
        system: str,
        prompt: str,
        verified: Any,
        check: Callable[[T], str | None] | None = None,
    ) -> T | None:
        """Validated model output, or None so the caller falls back to rules.

        Output that fails a check gets one repair attempt that names the problem.
        """
        if self._model is None:
            return None
        key = hashlib.sha256(f"{self._model.model_name}\0{schema.__name__}\0{system}\0{prompt}".encode()).hexdigest()
        hit = self._cache.get(key)
        if isinstance(hit, schema):
            return hit
        attempt_prompt = prompt
        for attempt in range(2):
            output = await self._generate(schema, system, attempt_prompt)
            if output is None:
                return None
            problem = (check(output) if check else None) or grounding_problem(output, verified)
            if not problem:
                self._cache.set(key, output)
                return output
            logger.warning("Gemini output rejected (%s, try %d): %s", schema.__name__, attempt + 1, problem)
            self.rejected = f"{schema.__name__}: {problem}"
            attempt_prompt = f"{prompt}\n\n{REPAIR_NOTE.format(problem=problem)}"
        return None
