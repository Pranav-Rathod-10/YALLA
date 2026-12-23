"""Manage a trip: per-trip requests, travellers and dropping out (GAP-06)."""

from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from tests.conftest import Login
from tests.test_requests import RIDER, RIDER2, setup_trip


async def test_host_lists_requests_on_one_trip_by_status(
    client: AsyncClient, session: AsyncSession, login: Login
) -> None:
    trip, host = await setup_trip(client, session, login)
    rider, rider2 = await login(RIDER, name="Mary N"), await login(RIDER2, name="Daniel R")
    a = (await client.post(f"/v1/trips/{trip['id']}/requests", json={}, headers=rider)).json()
    await client.post(f"/v1/trips/{trip['id']}/requests", json={}, headers=rider2)
    await client.patch(f"/v1/requests/{a['id']}", json={"status": "accepted"}, headers=host)

    url = f"/v1/trips/{trip['id']}/requests"
    pending = (await client.get(url, params={"status": "pending"}, headers=host)).json()
    assert [r["requester"]["name"] for r in pending] == ["Daniel R"]
    everyone = (await client.get(url, headers=host)).json()
    assert len(everyone) == 2
    assert (await client.get(url, headers=rider)).status_code == 403


async def test_travellers_and_dropping_out(
    client: AsyncClient, session: AsyncSession, login: Login
) -> None:
    trip, host = await setup_trip(client, session, login, joining="instant")
    rider, rider2 = await login(RIDER, name="Mary N"), await login(RIDER2, name="Daniel R")
    for who in (rider, rider2):
        await client.post(f"/v1/trips/{trip['id']}/requests", json={}, headers=who)

    r = await client.delete(f"/v1/trips/{trip['id']}/membership", headers=rider)
    assert r.status_code == 204
    people = (await client.get(f"/v1/trips/{trip['id']}/travellers", headers=host)).json()
    assert [(p["user"]["name"], p["status"]) for p in people] == [
        ("Daniel R", "travelling"),
        ("Mary N", "dropped_out"),
    ]
    detail = (await client.get(f"/v1/trips/{trip['id']}", headers=host)).json()
    assert detail["seats_taken"] == 1
    # Not on the trip any more: leaving again is a 404, the host cannot leave their own trip.
    assert (
        await client.delete(f"/v1/trips/{trip['id']}/membership", headers=rider)
    ).status_code == 404
    assert (
        await client.delete(f"/v1/trips/{trip['id']}/membership", headers=host)
    ).status_code == 409
