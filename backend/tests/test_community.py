from datetime import UTC, datetime, timedelta
from typing import Any

import httpx
import pytest

from app.schemas.community import BulletinNarrative
from app.services.community_service import co2_per_pledge, new_code
from tests.helpers import FakeModel, api_client

CIRCLE: dict[str, Any] = {
    "name": "Green Park Block C",
    "place_name": "Green Park, Delhi",
    "latitude": 28.56,
    "longitude": 77.2,
}
NEIGHBOUR = {"name": "Neighbour", "email": "neighbour@example.com", "password": "other-pass-99"}


async def _as_neighbour(client: httpx.AsyncClient) -> None:
    client.cookies.clear()
    assert (await client.post("/api/auth/signup", json=NEIGHBOUR)).status_code == 201


async def test_guests_cannot_use_communities() -> None:
    async with api_client() as client:
        assert (await client.get("/api/communities")).status_code == 401
        response = await client.post("/api/communities", json=CIRCLE)
        assert response.status_code == 401 and "community" in response.json()["detail"]


async def test_create_join_pledge_and_collective_impact() -> None:
    async with api_client(signed_in=True) as client:
        created = await client.post("/api/communities", json=CIRCLE)
        assert created.status_code == 201, created.text
        circle = created.json()
        assert circle["members"] == 1 and circle["is_creator"] and len(circle["code"]) == 8

        detail = (await client.get(f"/api/communities/{circle['id']}?simulate=true")).json()
        assert detail["naqi"] == 418 and detail["alert"] is True
        assert detail["plan"]["stance"] == "stay_in"
        assert detail["bulletin_source"] == "rules" and len(detail["bulletin"]["points"]) == 3
        day = detail["day"]
        pledged = await client.put(
            f"/api/communities/{circle['id']}/pledges", json={"action_id": "shared_trip", "day": day}
        )
        assert pledged.status_code == 204

        await _as_neighbour(client)
        joined = await client.post("/api/communities/join", json={"code": circle["code"].lower()})
        assert joined.status_code == 200 and joined.json()["members"] == 2 and not joined.json()["is_creator"]
        for action in ("shared_trip", "no_burning"):
            await client.put(f"/api/communities/{circle['id']}/pledges", json={"action_id": action, "day": day})

        detail = (await client.get(f"/api/communities/{circle['id']}")).json()
    tallies = {a["id"]: a for a in detail["actions"]}
    assert tallies["shared_trip"]["today"] == 2 and tallies["shared_trip"]["mine_today"]
    assert tallies["no_burning"]["today"] == 1 and tallies["no_burning"]["co2_kg_per_pledge"] is None
    assert detail["collective"] == {
        "members": 2,
        "active_today": 2,
        "pledges_week": 3,
        "co2_saved_kg_week": round(2 * co2_per_pledge()["shared_trip"], 2),
    }
    # Members see counts, never each other's names or emails.
    assert "Neighbour" not in str(detail) and "example.com" not in str(detail)


async def test_unpledge_leave_and_last_member_deletes() -> None:
    async with api_client(signed_in=True) as client:
        circle = (await client.post("/api/communities", json=CIRCLE)).json()
        day = datetime.now(UTC).date().isoformat()
        url = f"/api/communities/{circle['id']}/pledges"
        await client.put(url, json={"action_id": "wet_sweep", "day": day})
        await client.put(url, json={"action_id": "wet_sweep", "day": day, "done": False})
        detail = (await client.get(f"/api/communities/{circle['id']}")).json()
        assert detail["collective"]["pledges_week"] == 0
        assert (await client.delete(f"/api/communities/{circle['id']}/membership")).status_code == 204
        assert (await client.get("/api/communities")).json() == []
        assert (await client.post("/api/communities/join", json={"code": circle["code"]})).status_code == 404


async def test_non_members_cannot_see_or_pledge() -> None:
    async with api_client(signed_in=True) as client:
        circle = (await client.post("/api/communities", json=CIRCLE)).json()
        await _as_neighbour(client)
        assert (await client.get(f"/api/communities/{circle['id']}")).status_code == 404
        day = datetime.now(UTC).date().isoformat()
        pledge = await client.put(
            f"/api/communities/{circle['id']}/pledges", json={"action_id": "no_burning", "day": day}
        )
        assert pledge.status_code == 404


async def test_limits_and_validation() -> None:
    async with api_client(signed_in=True) as client:
        for i in range(5):
            assert (await client.post("/api/communities", json={**CIRCLE, "name": f"Circle {i}"})).status_code == 201
        too_many = await client.post("/api/communities", json=CIRCLE)
        assert too_many.status_code == 400 and "at most 5" in too_many.json()["detail"]
        circle_id = (await client.get("/api/communities")).json()[0]["id"]
        old_day = (datetime.now(UTC).date() - timedelta(days=5)).isoformat()
        url = f"/api/communities/{circle_id}/pledges"
        assert (await client.put(url, json={"action_id": "no_burning", "day": old_day})).status_code == 422
        today = datetime.now(UTC).date().isoformat()
        assert (await client.put(url, json={"action_id": "fly_to_moon", "day": today})).status_code == 400
        cross = await client.post("/api/communities", json=CIRCLE, headers={"Origin": "https://evil.example"})
        assert cross.status_code == 403


@pytest.mark.parametrize(
    "body",
    [
        {**CIRCLE, "name": "x"},
        {**CIRCLE, "name": "x" * 61},
        {**CIRCLE, "latitude": 91},
        {**CIRCLE, "extra": 1},
    ],
)
async def test_create_validation(body: dict[str, Any]) -> None:
    async with api_client(signed_in=True) as client:
        assert (await client.post("/api/communities", json=body)).status_code == 422


async def test_markup_is_stripped_from_names() -> None:
    async with api_client(signed_in=True) as client:
        circle = (await client.post("/api/communities", json={**CIRCLE, "name": "<b>Block C</b>"})).json()
    assert "<" not in circle["name"] and "Block C" in circle["name"]


async def test_gemini_bulletin_is_used_when_grounded() -> None:
    bulletin = BulletinNarrative(
        headline="Severe smog today (NAQI 418): stay in and skip outdoor play.",
        points=["Go out only in the cleanest window.", "No burning anywhere.", "Every pledge counts."],
    )
    async with api_client(signed_in=True, model=FakeModel(reply=lambda _p: bulletin)) as client:
        circle = (await client.post("/api/communities", json=CIRCLE)).json()
        detail = (await client.get(f"/api/communities/{circle['id']}?simulate=true")).json()
    assert detail["bulletin_source"] == "gemini"


def test_codes_avoid_confusable_characters() -> None:
    codes = {new_code() for _ in range(200)}
    assert len(codes) == 200
    assert all(len(c) == 8 and not set(c) & set("01IO") for c in codes)
