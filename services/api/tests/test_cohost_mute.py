"""Co-host (GAP-07) and muting a trip's notifications (GAP-09)."""

from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import SessionLocal
from app.workers.outbox import drain
from tests.conftest import Login
from tests.test_alerts import FakeSender
from tests.test_requests import RIDER, RIDER2, setup_trip

RIDER3 = "+919800000004"


async def test_host_makes_a_traveller_cohost(
    client: AsyncClient, session: AsyncSession, login: Login
) -> None:
    trip, host = await setup_trip(client, session, login, joining="instant")
    rider = await login(RIDER, name="Mary N")
    joined = (await client.post(f"/v1/trips/{trip['id']}/requests", json={}, headers=rider)).json()
    rider_id = joined["requester"]["id"]
    url = f"/v1/trips/{trip['id']}/cohost"

    assert (await client.put(url, json={"user_id": rider_id}, headers=rider)).status_code == 403
    r = await client.put(url, json={"user_id": rider_id}, headers=host)
    assert r.status_code == 200, r.text
    assert r.json()["cohost_id"] == rider_id

    r = await client.delete(url, headers=host)
    assert r.json()["cohost_id"] is None


async def test_cohost_must_be_on_the_trip(
    client: AsyncClient, session: AsyncSession, login: Login
) -> None:
    trip, host = await setup_trip(client, session, login)
    outsider = await login(RIDER2)
    me = (await client.get("/v1/me", headers=outsider)).json()
    r = await client.put(f"/v1/trips/{trip['id']}/cohost", json={"user_id": me["id"]}, headers=host)
    assert (r.status_code, r.json()["code"]) == (422, "not_a_traveller")


async def test_cohost_can_decide_requests_until_they_leave(
    client: AsyncClient, session: AsyncSession, login: Login
) -> None:
    trip, host = await setup_trip(client, session, login, joining="approval", passenger_seats=3)
    cohost = await login(RIDER, name="Mary N")
    req = (await client.post(f"/v1/trips/{trip['id']}/requests", json={}, headers=cohost)).json()
    await client.patch(f"/v1/requests/{req['id']}", json={"status": "accepted"}, headers=host)
    await client.put(
        f"/v1/trips/{trip['id']}/cohost", json={"user_id": req["requester"]["id"]}, headers=host
    )

    newcomer = await login(RIDER2, name="Daniel R")
    req2 = (await client.post(f"/v1/trips/{trip['id']}/requests", json={}, headers=newcomer)).json()
    pending = await client.get(
        f"/v1/trips/{trip['id']}/requests", params={"status": "pending"}, headers=cohost
    )
    assert [r["requester"]["name"] for r in pending.json()] == ["Daniel R"]
    r = await client.patch(
        f"/v1/requests/{req2['id']}", json={"status": "accepted"}, headers=cohost
    )
    assert r.status_code == 200, r.text

    # Co-hosts may not edit or delete the trip.
    r = await client.patch(f"/v1/trips/{trip['id']}", json={"passenger_seats": 3}, headers=cohost)
    assert r.status_code == 403

    await client.delete(f"/v1/trips/{trip['id']}/membership", headers=cohost)
    detail = (await client.get(f"/v1/trips/{trip['id']}", headers=host)).json()
    assert detail["cohost_id"] is None


async def test_muted_trip_skips_push_but_keeps_alerts(
    client: AsyncClient, session: AsyncSession, login: Login
) -> None:
    trip, host = await setup_trip(client, session, login, joining="instant")
    await drain(SessionLocal, FakeSender())  # flush anything from setup

    r = await client.put(f"/v1/trips/{trip['id']}/mute", headers=host)
    assert r.status_code == 204
    assert (await client.get(f"/v1/trips/{trip['id']}", headers=host)).json()["muted"] is True

    rider = await login(RIDER)
    await client.post(f"/v1/trips/{trip['id']}/requests", json={}, headers=rider)
    sender = FakeSender()
    await drain(SessionLocal, sender)
    assert sender.sent == []
    assert len((await client.get("/v1/me/alerts", headers=host)).json()) == 1

    await client.delete(f"/v1/trips/{trip['id']}/mute", headers=host)
    rider3 = await login(RIDER3)
    await client.post(f"/v1/trips/{trip['id']}/requests", json={}, headers=rider3)
    await drain(SessionLocal, sender)
    assert len(sender.sent) == 1
