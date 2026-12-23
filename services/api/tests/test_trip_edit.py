"""Edit, delete and the Trip full switch (GAP-05, GAP-06)."""

from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from tests.conftest import Login
from tests.test_requests import RIDER, RIDER2, setup_trip


async def test_host_edits_trip_fields(
    client: AsyncClient, session: AsyncSession, login: Login
) -> None:
    trip, host = await setup_trip(client, session, login)
    r = await client.patch(
        f"/v1/trips/{trip['id']}",
        json={"passenger_seats": 3, "window_start": "19:30", "females_only": True},
        headers=host,
    )
    assert r.status_code == 200, r.text
    out = r.json()
    assert (out["passenger_seats"], out["females_only"]) == (3, True)
    assert out["departs_at"].endswith("19:30:00+05:30")


async def test_only_the_host_can_edit_or_delete(
    client: AsyncClient, session: AsyncSession, login: Login
) -> None:
    trip, _ = await setup_trip(client, session, login)
    rider = await login(RIDER)
    r = await client.patch(f"/v1/trips/{trip['id']}", json={"passenger_seats": 1}, headers=rider)
    assert r.status_code == 403
    r = await client.delete(f"/v1/trips/{trip['id']}", headers=rider)
    assert r.status_code == 403


async def test_seats_cannot_go_below_people_going(
    client: AsyncClient, session: AsyncSession, login: Login
) -> None:
    trip, host = await setup_trip(client, session, login, joining="instant", passenger_seats=2)
    for phone in (RIDER, RIDER2):
        await client.post(f"/v1/trips/{trip['id']}/requests", json={}, headers=await login(phone))
    r = await client.patch(f"/v1/trips/{trip['id']}", json={"passenger_seats": 1}, headers=host)
    assert r.status_code == 422
    assert r.json()["code"] == "seats_below_taken"


async def test_edit_rejects_past_dates_with_422(
    client: AsyncClient, session: AsyncSession, login: Login
) -> None:
    trip, host = await setup_trip(client, session, login)
    r = await client.patch(
        f"/v1/trips/{trip['id']}", json={"depart_date": "2020-01-01"}, headers=host
    )
    assert r.status_code == 422
    assert r.json()["code"] == "past_date"


async def test_trip_full_switch_blocks_accepting(
    client: AsyncClient, session: AsyncSession, login: Login
) -> None:
    trip, host = await setup_trip(client, session, login, passenger_seats=3)
    rider = await login(RIDER)
    req = (await client.post(f"/v1/trips/{trip['id']}/requests", json={}, headers=rider)).json()

    r = await client.patch(f"/v1/trips/{trip['id']}", json={"full": True}, headers=host)
    assert (r.json()["status"], r.json()["full"]) == ("full", True)
    r = await client.patch(f"/v1/requests/{req['id']}", json={"status": "accepted"}, headers=host)
    assert r.status_code == 409
    assert r.json()["code"] == "trip_full"

    r = await client.patch(f"/v1/trips/{trip['id']}", json={"full": False}, headers=host)
    assert (r.json()["status"], r.json()["full"]) == ("open", False)
    r = await client.patch(f"/v1/requests/{req['id']}", json={"status": "accepted"}, headers=host)
    assert r.status_code == 200


async def test_delete_cancels_and_alerts_travellers(
    client: AsyncClient, session: AsyncSession, login: Login
) -> None:
    trip, host = await setup_trip(client, session, login, joining="instant")
    rider = await login(RIDER)
    await client.post(f"/v1/trips/{trip['id']}/requests", json={}, headers=rider)

    r = await client.delete(f"/v1/trips/{trip['id']}", headers=host)
    assert r.status_code == 204
    assert (await client.get("/v1/trips", headers=rider)).json() == []
    alerts = (await client.get("/v1/me/alerts", headers=rider)).json()
    assert alerts[0]["kind"] == "trip_cancelled"
    assert alerts[0]["trip_id"] == trip["id"]
    sent = (await client.get("/v1/me/requests", params={"direction": "sent"}, headers=rider)).json()
    assert sent[0]["status"] == "cancelled"
