"""Profile: home place, onboarding and stats (GAP-02, GAP-10)."""

from datetime import date

from httpx import AsyncClient
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from tests.conftest import Login
from tests.test_requests import RIDER, RIDER2, setup_trip


async def test_onboarding_needs_gender_and_home_place(
    client: AsyncClient, session: AsyncSession, login: Login
) -> None:
    trip, host = await setup_trip(client, session, login)
    me = (await client.get("/v1/me", headers=host)).json()
    assert (me["onboarded"], me["home_place"], me["email"], me["age"]) == (False, None, None, None)

    born = date(date.today().year - 30, 1, 1).isoformat()
    r = await client.patch(
        "/v1/me",
        json={
            "gender": "female",
            "home_place_id": trip["from_place"]["id"],
            "birth_date": born,
        },
        headers=host,
    )
    me = r.json()
    assert me["onboarded"] is True
    assert me["home_place"]["name"] == "Panjim"
    assert me["age"] in (29, 30)


async def test_stats_count_past_trips_and_buddies(
    client: AsyncClient, session: AsyncSession, login: Login
) -> None:
    trip, host = await setup_trip(client, session, login, joining="instant")
    for phone in (RIDER, RIDER2):
        await client.post(f"/v1/trips/{trip['id']}/requests", json={}, headers=await login(phone))

    me = (await client.get("/v1/me", headers=host)).json()
    assert (me["trips_count"], me["buddies_count"], me["last_trip_at"]) == (0, 0, None)
    assert me["rating"] is None

    await session.execute(
        text("UPDATE trips SET departs_at = now() - interval '1 day' WHERE id = :id"),
        {"id": trip["id"]},
    )
    await session.commit()
    me = (await client.get("/v1/me", headers=host)).json()
    assert (me["trips_count"], me["buddies_count"]) == (1, 2)
    assert me["last_trip_at"] is not None
    rider = (await client.get("/v1/me", headers=await login(RIDER))).json()
    assert (rider["trips_count"], rider["buddies_count"]) == (1, 2)
