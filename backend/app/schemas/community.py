"""Neighbourhood clean-air circles: a shared alert, a shared plan and collective pledges.

Members see counts, never each other's names or emails.
"""

from datetime import UTC, date, datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.schemas.planner import DailyPlan, NarrativeSource
from app.schemas.shield import Language
from app.services.sanitize import sanitize_user_text

CODE_PATTERN = r"^[A-HJ-NP-Z2-9]{8}$"  # no 0/O or 1/I, so codes read out loud survive


class CommunityCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(min_length=2, max_length=60, description="e.g. 'Green Park Block C' or 'Sunrise Apartments'")
    place_name: str = Field(min_length=1, max_length=80)
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)

    @field_validator("name", "place_name")
    @classmethod
    def _clean(cls, value: str) -> str:
        cleaned = sanitize_user_text(value, max_length=80)
        if len(cleaned) < 1:
            raise ValueError("must not be empty")
        return cleaned


class JoinRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    code: str = Field(min_length=8, max_length=12)

    @field_validator("code")
    @classmethod
    def _normalize(cls, value: str) -> str:
        return value.strip().upper().replace("-", "").replace(" ", "")


class PledgeRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    action_id: str = Field(pattern=r"^[a-z_]{1,40}$")
    done: bool = True
    day: date = Field(description="The community's local date from the detail view")

    @field_validator("day")
    @classmethod
    def _near_today(cls, value: date) -> date:
        today = datetime.now(UTC).date()
        if abs((value - today).days) > 1:
            raise ValueError("pledges are for today only")
        return value


class CommunitySummary(BaseModel):
    id: int
    name: str
    code: str
    place_name: str
    latitude: float
    longitude: float
    members: int
    is_creator: bool


class ActionTally(BaseModel):
    id: str
    title: str
    today: int = Field(description="Pledges by members today")
    week: int = Field(description="Pledges in the last 7 days")
    mine_today: bool
    co2_kg_per_pledge: float | None = None


class Collective(BaseModel):
    members: int
    active_today: int
    pledges_week: int
    co2_saved_kg_week: float


class BulletinNarrative(BaseModel):
    headline: str = Field(description="One sentence for the whole group about today's air and what to do")
    points: list[str] = Field(description="3 short points for the group")


class CommunityDetail(BaseModel):
    community: CommunitySummary
    naqi: int
    category: str
    color: str
    alert: bool = Field(description="True when the shared plan says limit or stay in")
    plan: DailyPlan
    actions: list[ActionTally]
    collective: Collective
    bulletin: BulletinNarrative
    bulletin_source: NarrativeSource
    day: str = Field(description="The community's local date, YYYY-MM-DD")


class DetailQuery(BaseModel):
    language: Language = "en"
    simulate: bool = False
