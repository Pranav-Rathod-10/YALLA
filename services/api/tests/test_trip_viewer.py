"""Viewer flags and traveller avatars on trips (GAP-03, GAP-04, GAP-13)."""

from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from tests.conftest import Login
from tests.test_requests import RIDER, RIDER2, setup_trip


async def test_list_items_carry_travellers_saved_and_host_flag(
    client: AsyncClient, session: AsyncSession, login: Login
) -> None:
    trip, host = await setup_trip(client, session, login, joining="instant")
    rider = await login(RIDER, name="Meera N")
    await client.post(f"/v1/trips/{trip['id']}/requests", json={}, headers=rider)
    await client.put(f"/v1/trips/{trip['id']}/save", headers=rider)

    [item] = (await client.get("/v1/trips", headers=rider)).json()
    assert [t["name"] for t in item["travellers"]] == ["Pranav R", "Meera N"]
    assert (item["saved"], item["is_host"], item["is_traveller"]) == (True, False, True)

    [item] = (await client.get("/v1/trips", headers=host)).json()
    assert (item["saved"], item["is_host"], item["is_traveller"]) == (False, True, False)


async def test_detail_shows_my_request(
    client: AsyncClient, session: AsyncSession, login: Login
) -> None:
    trip, host = await setup_trip(client, session, login)
    rider = await login(RIDER)
    visitor = await login(RIDER2)
    req = (await client.post(f"/v1/trips/{trip['id']}/requests", json={}, headers=rider)).json()

    detail = (await client.get(f"/v1/trips/{trip['id']}", headers=rider)).json()
    assert detail["my_request"] == {"id": req["id"], "status": "pending"}
    assert detail["is_traveller"] is False

    await client.patch(f"/v1/requests/{req['id']}", json={"status": "accepted"}, headers=host)
    detail = (await client.get(f"/v1/trips/{trip['id']}", headers=rider)).json()
    assert detail["my_request"]["status"] == "accepted"
    assert detail["is_traveller"] is True

    detail = (await client.get(f"/v1/trips/{trip['id']}", headers=visitor)).json()
    assert (detail["my_request"], detail["is_traveller"], detail["is_host"]) == (None, False, False)
