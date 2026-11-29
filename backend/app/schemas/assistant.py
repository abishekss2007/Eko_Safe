"""Models for the lifestyle profile, the personal low-emission routine and the AI assistant chat."""

import re
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.data import Impact, Mode
from app.schemas.air import AirReport
from app.schemas.planner import DailyPlan, NarrativeSource, _Located
from app.schemas.shield import MemberInput
from app.services.sanitize import sanitize_user_text

_HHMM = re.compile(r"^([01]\d|2[0-3]):[0-5]\d$")


class Lifestyle(BaseModel):
    """How the family lives day to day. Kept in the browser; sent only with a request."""

    model_config = ConfigDict(extra="forbid")

    commute_mode: Mode | None = Field(default=None, description="None: no regular commute (works from home).")
    commute_km: float = Field(default=0, ge=0, le=100, description="One way.")
    commute_days: int = Field(default=5, ge=0, le=7, description="Commute days per week.")
    departure: str = Field(default="09:00", pattern=_HHMM.pattern)
    exercise: Literal["none", "morning", "evening"] = "none"
    cooking_fuel: Literal["lpg", "induction", "solid_fuel"] = "lpg"
    has_purifier: bool = False
    incense_or_coil: bool = False
    diesel_generator_hours_week: float = Field(default=0, ge=0, le=100)
    burns_waste: bool = Field(default=False, description="Leaves, garden or kitchen waste burnt at home.")


SuggestionKind = Literal["routine", "indoor", "sustainable"]


class Suggestion(BaseModel):
    """One routine suggestion with its timing and estimated impact."""

    id: str
    kind: SuggestionKind
    title: str
    when: str | None = Field(default=None, description="HH:MM-HH:MM or a short time hint.")
    impact: Impact
    reason: str = Field(description="Rule-based cause and effect, with the verified numbers.")
    co2_saved_kg_week: float | None = None
    dose_saved_ug_week: float | None = None


class RoutinePlan(BaseModel):
    """Deterministic, lifestyle-aware routine for today and the week."""

    stance: Literal["stay_in", "limit", "normal"]
    suggestions: list[Suggestion]
    co2_saved_kg_week: float
    dose_saved_ug_week: float


class RoutineRequest(_Located):
    """Request for a low-emission routine at a place."""

    lifestyle: Lifestyle = Field(default_factory=Lifestyle)


class RoutineNarrative(BaseModel):
    """Gemini's explanation of a routine, checked against verified numbers."""

    headline: str = Field(description="One sentence: today's routine for this family and its biggest impact")
    explanations: list[str] = Field(description="One short sentence per suggestion, same order, on its direct impact")


class RoutineResponse(BaseModel):
    """A routine with the air report and its explanation."""

    air: AirReport
    routine: RoutinePlan
    narrative: RoutineNarrative
    narrative_source: NarrativeSource


# ---------------- Assistant chat ----------------


class ChatTurn(BaseModel):
    """One earlier message in an assistant conversation."""

    model_config = ConfigDict(extra="forbid")

    role: Literal["user", "assistant"]
    text: str = Field(min_length=1, max_length=1200)

    @field_validator("text")
    @classmethod
    def _clean(cls, value: str) -> str:
        return sanitize_user_text(value, max_length=1200)


class AssistantRequest(_Located):
    """A question to the assistant with optional lifestyle and family context."""

    message: str = Field(min_length=1, max_length=500)
    history: list[ChatTurn] = Field(default_factory=list, max_length=8)
    lifestyle: Lifestyle | None = None
    members: list[MemberInput] = Field(default_factory=list, max_length=10)
    place_name: str = Field(default="", max_length=80)

    @field_validator("message", "place_name")
    @classmethod
    def _clean(cls, value: str) -> str:
        return sanitize_user_text(value, max_length=500)


class AssistantAction(BaseModel):
    """A concrete action the assistant recommends."""

    title: str = Field(description="A short, specific action")
    impact: str = Field(description="One sentence on its direct effect on exposure or emissions, with verified numbers")


class AssistantReply(BaseModel):
    """The assistant's grounded answer, actions and follow-up questions."""

    answer: str = Field(description="2-5 sentence answer to the question, grounded in the verified data")
    actions: list[AssistantAction] = Field(description="0-4 actions, most useful first")
    follow_ups: list[str] = Field(description="2-3 short follow-up questions the family might ask next")


class AssistantResponse(BaseModel):
    """The assistant's reply with where it came from and the air it used."""

    reply: AssistantReply
    source: NarrativeSource
    topic: str = Field(description="What the rules matched: routine, indoor, commute, sustainable, health, community.")
    naqi: int
    category: str
    plan: DailyPlan
