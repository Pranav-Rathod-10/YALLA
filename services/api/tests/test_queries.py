"""Queries: a rider asks the host before requesting (GAP-11), and the host replies."""

from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from tests.conftest import Login
from tests.test_requests import RIDER, RIDER2, setup_trip


async def test_rider_asks_and_host_replies(
    client: AsyncClient, session: AsyncSession, login: Login
) -> None:
    trip, host = await setup_trip(client, session, login)
    rider, other = await login(RIDER, name="Mary N"), await login(RIDER2, name="Daniel R")
    url = f"/v1/trips/{trip['id']}/queries"

    r = await client.post(url, json={"text": "Is there room for a big bag?"}, headers=rider)
    assert r.status_code == 201, r.text
    q = r.json()
    assert (q["asker"]["name"], q["reply"]) == ("Mary N", None)
    await client.post(url, json={"text": "AC cab?"}, headers=other)

    # Host sees every query; a rider sees only their own.
    assert len((await client.get(url, headers=host)).json()) == 2
    mine = (await client.get(url, headers=rider)).json()
    assert [x["text"] for x in mine] == ["Is there room for a big bag?"]

    r = await client.post(
        f"{url}/{q['id']}/reply", json={"text": "Yes, the SUV has space."}, headers=host
    )
    assert r.status_code == 200, r.text
    assert r.json()["reply"] == "Yes, the SUV has space."
    assert r.json()["replied_at"] is not None

    alerts = (await client.get("/v1/me/alerts", headers=host)).json()
    assert {a["kind"] for a in alerts} == {"query"}
    rider_alerts = (await client.get("/v1/me/alerts", headers=rider)).json()
    assert rider_alerts[0]["kind"] == "query"
    assert rider_alerts[0]["trip_id"] == trip["id"]


async def test_query_rules(client: AsyncClient, session: AsyncSession, login: Login) -> None:
    trip, host = await setup_trip(client, session, login)
    rider = await login(RIDER)
    url = f"/v1/trips/{trip['id']}/queries"
    r = await client.post(url, json={"text": "Can I ask myself?"}, headers=host)
    assert (r.status_code, r.json()["code"]) == (400, "own_trip")
    assert (await client.post(url, json={"text": "x" * 1025}, headers=rider)).status_code == 422

    q = (await client.post(url, json={"text": "Hi"}, headers=rider)).json()
    r = await client.post(f"{url}/{q['id']}/reply", json={"text": "me?"}, headers=rider)
    assert r.status_code == 403
