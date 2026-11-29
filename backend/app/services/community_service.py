"""Neighbourhood clean-air circles stored in the accounts database (Postgres or SQLite).

A circle has a place, so every member sees the same air alert and the same daily plan, a
Gemini-written bulletin for the group, and collective pledges. Members see counts only.
"""

import secrets
import time
from datetime import date, timedelta
from typing import Any

from app.data import get_assumptions
from app.engines.plan import daily_plan
from app.prompts.assistant import bulletin_prompts
from app.schemas.air import AirReport
from app.schemas.community import (
    ActionTally,
    BulletinNarrative,
    Collective,
    CommunityCreate,
    CommunityDetail,
    CommunitySummary,
)
from app.schemas.planner import DailyPlan
from app.services.air_service import AirService
from app.services.auth_service import AuthService
from app.services.database import Connection
from app.services.narrator import Narrator
from app.services.planner_service import air_facts, window_text

CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"  # matches CODE_PATTERN
CODE_LENGTH = 8


class CommunityError(ValueError):
    """A message the app can show as-is (400/404)."""

    def __init__(self, message: str, status: int = 400) -> None:
        super().__init__(message)
        self.status = status


def new_code() -> str:
    """Return a random, unambiguous invite code."""
    return "".join(secrets.choice(CODE_ALPHABET) for _ in range(CODE_LENGTH))


def co2_per_pledge() -> dict[str, float]:
    """Shared-trip pledges are worth one round trip of the assumed length; others are counted only."""
    rules = get_assumptions()
    modes = rules.commute.modes
    trip = rules.community.assumed_trip_km * rules.lifestyle.trips_per_day
    return {
        a.id: round(trip * (modes[a.from_mode].co2_kg_per_km - modes[a.to_mode].co2_kg_per_km), 2)
        for a in rules.community.actions
        if a.from_mode and a.to_mode
    }


def rules_bulletin(air: AirReport, plan: DailyPlan, collective: Collective) -> BulletinNarrative:
    """Write a community bulletin from the engines alone when Gemini is unavailable."""
    if plan.stance == "normal":
        headline = f"{air.naqi.category} air today (NAQI {air.naqi.value}): a good day to be outside together."
    else:
        headline = (
            f"{air.naqi.category} air today (NAQI {air.naqi.value}): limit time outside and "
            f"keep children's play to {window_text(air)}."
        )
    saved = (
        f" and saved {collective.co2_saved_kg_week:g} kg CO2 through shared trips."
        if collective.co2_saved_kg_week
        else "."
    )
    points = [
        plan.actions[0].text,
        "Shared action today: no burning of leaves, garbage or wood anywhere in the neighbourhood.",
        f"This week the group made {collective.pledges_week} clean-air pledges" + saved,
    ]
    return BulletinNarrative(headline=headline, points=points)


def _summary(row: Any, user_id: int) -> CommunitySummary:
    return CommunitySummary(
        id=row[0],
        name=row[1],
        code=row[2],
        place_name=row[3],
        latitude=row[4],
        longitude=row[5],
        members=row[7],
        is_creator=row[6] == user_id,
    )


_SELECT = (
    "SELECT c.id, c.name, c.code, c.place_name, c.latitude, c.longitude, c.created_by, "
    "(SELECT COUNT(*) FROM community_members m2 WHERE m2.community_id = c.id) "
    "FROM communities c JOIN community_members m ON m.community_id = c.id AND m.user_id = ? "
)


class CommunityService:
    """Community circles: membership, pledges, shared alerts and AI bulletins."""

    def __init__(self, auth: AuthService, air: AirService, narrator: Narrator) -> None:
        self._auth = auth
        self._air = air
        self._narrator = narrator

    async def mine(self, user_id: int) -> list[CommunitySummary]:
        """List the communities a user belongs to."""

        def read(db: Connection) -> list[CommunitySummary]:
            rows = db.execute(_SELECT + "ORDER BY m.joined_at", (user_id,)).fetchall()
            return [_summary(r, user_id) for r in rows]

        return await self._auth.transact(read)

    async def create(self, user_id: int, body: CommunityCreate) -> CommunitySummary:
        """Start a community and join it as its creator."""
        limit = get_assumptions().community.max_communities_per_user

        def write(db: Connection) -> CommunitySummary:
            count = db.execute("SELECT COUNT(*) FROM community_members WHERE user_id = ?", (user_id,)).fetchone()[0]
            if count >= limit:
                raise CommunityError(f"You can be in at most {limit} communities. Leave one first.")
            now = int(time.time())
            for _ in range(5):
                code = new_code()
                if db.execute("SELECT 1 FROM communities WHERE code = ?", (code,)).fetchone() is None:
                    break
            row = db.execute(
                "INSERT INTO communities (name, code, place_name, latitude, longitude, created_by, created_at) "
                "VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id",
                (body.name, code, body.place_name, body.latitude, body.longitude, user_id, now),
            ).fetchone()
            db.execute(
                "INSERT INTO community_members (community_id, user_id, joined_at) VALUES (?, ?, ?)",
                (row[0], user_id, now),
            )
            return _summary(db.execute(_SELECT + "WHERE c.id = ?", (user_id, row[0])).fetchone(), user_id)

        return await self._auth.transact(write)

    async def join(self, user_id: int, code: str) -> CommunitySummary:
        """Join a community by invite code."""
        limit = get_assumptions().community.max_communities_per_user

        def write(db: Connection) -> CommunitySummary:
            found = db.execute("SELECT id FROM communities WHERE code = ?", (code,)).fetchone()
            if found is None:
                raise CommunityError("No community has that invite code. Check it with the person who shared it.", 404)
            member = db.execute(
                "SELECT 1 FROM community_members WHERE community_id = ? AND user_id = ?", (found[0], user_id)
            ).fetchone()
            if member is None:
                count = db.execute("SELECT COUNT(*) FROM community_members WHERE user_id = ?", (user_id,)).fetchone()[0]
                if count >= limit:
                    raise CommunityError(f"You can be in at most {limit} communities. Leave one first.")
                db.execute(
                    "INSERT INTO community_members (community_id, user_id, joined_at) VALUES (?, ?, ?)",
                    (found[0], user_id, int(time.time())),
                )
            return _summary(db.execute(_SELECT + "WHERE c.id = ?", (user_id, found[0])).fetchone(), user_id)

        return await self._auth.transact(write)

    async def leave(self, user_id: int, community_id: int) -> None:
        """Leave a community; it is deleted when the last member leaves."""

        def write(db: Connection) -> None:
            db.execute("DELETE FROM community_members WHERE community_id = ? AND user_id = ?", (community_id, user_id))
            db.execute("DELETE FROM community_pledges WHERE community_id = ? AND user_id = ?", (community_id, user_id))
            left = db.execute(
                "SELECT COUNT(*) FROM community_members WHERE community_id = ?", (community_id,)
            ).fetchone()
            if left[0] == 0:
                db.execute("DELETE FROM communities WHERE id = ?", (community_id,))

        await self._auth.transact(write)

    async def _require(self, user_id: int, community_id: int) -> CommunitySummary:
        def read(db: Connection) -> CommunitySummary | None:
            row = db.execute(_SELECT + "WHERE c.id = ?", (user_id, community_id)).fetchone()
            return _summary(row, user_id) if row else None

        found = await self._auth.transact(read)
        if found is None:
            raise CommunityError("Community not found, or you are not a member.", 404)
        return found

    async def pledge(self, user_id: int, community_id: int, action_id: str, day: date, done: bool) -> None:
        """Mark or clear a member's pledge for a day."""
        if action_id not in {a.id for a in get_assumptions().community.actions}:
            raise CommunityError("Unknown action.")
        await self._require(user_id, community_id)

        def write(db: Connection) -> None:
            if done:
                db.execute(
                    "INSERT INTO community_pledges (community_id, user_id, action_id, day) VALUES (?, ?, ?, ?) "
                    "ON CONFLICT DO NOTHING",
                    (community_id, user_id, action_id, day.isoformat()),
                )
            else:
                db.execute(
                    "DELETE FROM community_pledges "
                    "WHERE community_id = ? AND user_id = ? AND action_id = ? AND day = ?",
                    (community_id, user_id, action_id, day.isoformat()),
                )

        await self._auth.transact(write)

    async def detail(self, user_id: int, community_id: int, language: str, simulate: bool) -> CommunityDetail:
        """Build a community's page: shared alert, plan, bulletin and tallies."""
        community = await self._require(user_id, community_id)
        air = await self._air.report(community.latitude, community.longitude, simulate=simulate)
        plan = daily_plan(air, None)
        today = air.current.time.date()
        week_start = (today - timedelta(days=6)).isoformat()

        def read(db: Connection) -> tuple[list[Any], int]:
            tallies = db.execute(
                "SELECT action_id, SUM(CASE WHEN day = ? THEN 1 ELSE 0 END), COUNT(*), "
                "SUM(CASE WHEN day = ? AND user_id = ? THEN 1 ELSE 0 END) "
                "FROM community_pledges WHERE community_id = ? AND day >= ? GROUP BY action_id",
                (today.isoformat(), today.isoformat(), user_id, community_id, week_start),
            ).fetchall()
            active = db.execute(
                "SELECT COUNT(DISTINCT user_id) FROM community_pledges WHERE community_id = ? AND day = ?",
                (community_id, today.isoformat()),
            ).fetchone()
            return tallies, int(active[0] or 0)

        rows, active = await self._auth.transact(read)
        by_id = {r[0]: (int(r[1] or 0), int(r[2] or 0), bool(r[3])) for r in rows}
        co2 = co2_per_pledge()
        actions = [
            ActionTally(
                id=a.id,
                title=a.title,
                today=by_id.get(a.id, (0, 0, False))[0],
                week=by_id.get(a.id, (0, 0, False))[1],
                mine_today=by_id.get(a.id, (0, 0, False))[2],
                co2_kg_per_pledge=co2.get(a.id),
            )
            for a in get_assumptions().community.actions
        ]
        collective = Collective(
            members=community.members,
            active_today=active,
            pledges_week=sum(a.week for a in actions),
            co2_saved_kg_week=round(sum(a.week * (a.co2_kg_per_pledge or 0) for a in actions), 2),
        )
        verified = {
            "community_place": community.place_name,
            "air": air_facts(air),
            "plan": plan.model_dump(),
            "actions": [a.title for a in actions],
            "collective": collective.model_dump(),
        }

        def check(n: BulletinNarrative) -> str | None:
            return None if 1 <= len(n.points) <= 4 else "bulletin needs 3 points"

        system, prompt = bulletin_prompts(verified, language)
        bulletin = await self._narrator.explain(BulletinNarrative, system, prompt, verified, check)
        return CommunityDetail(
            community=community,
            naqi=air.naqi.value,
            category=air.naqi.category,
            color=air.naqi.color,
            alert=plan.stance != "normal",
            plan=plan,
            actions=actions,
            collective=collective,
            bulletin=bulletin or rules_bulletin(air, plan, collective),
            bulletin_source="gemini" if bulletin else "rules",
            day=today.isoformat(),
        )
