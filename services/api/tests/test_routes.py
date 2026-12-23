"""Driving time, checkpoints, arrival time, Start ride and double bookings (YAL-070)."""

import uuid
from collections.abc import Sequence
from datetime import UTC, datetime, timedelta

import httpx
import pytest
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.models import Trip
from app.services.geo import LatLng
from app.services.ride import arrives_at, ride_minutes
from app.services.router import OsrmRouter, Route
from tests.conftest import Login, RouterSlot
from tests.factories import add_places
from tests.test_trips import trip_body


class FakeRouter:
    """35 minutes, plus 10 for each checkpoint."""

    def __init__(self) -> None:
        self.calls: list[int] = []

    async def route(self, points: Sequence[LatLng]) -> Route | None:
        self.calls.append(len(points))
        return Route(35 + 10 * (len(points) - 2), 21_340, "abc")


def test_ride_time_adds_the_buffer_and_rounds_up() -> None:
    assert ride_minutes(None) is None
    assert ride_minutes(35) == 50
    assert ride_minutes(36) == 55


def test_arrival_moves_when_late_and_stops_once_started() -> None:
    six = datetime(2027, 1, 5, 18, 0, tzinfo=UTC)
    trip = Trip(departs_at=six, drive_minutes=35)
    # The owner's example: a 6:00 ride of 50 minutes.
    assert arrives_at(trip, six - timedelta(hours=3)) == six + timedelta(minutes=50)
    assert arrives_at(trip, six + timedelta(minutes=10)) == six + timedelta(minutes=60)
    trip.started_at = six + timedelta(minutes=10)
    assert arrives_at(trip, six + timedelta(minutes=40)) == six + timedelta(minutes=60)
    assert arrives_at(Trip(departs_at=six)) is None


async def test_trip_stores_route_and_checkpoints(
    client: AsyncClient, session: AsyncSession, login: Login, router: RouterSlot
) -> None:
    router.current = fake = FakeRouter()
    places, headers = await add_places(session), await login()
    via = [str(places["Calangute"].id), str(places["Anjuna"].id)]
    ends = {"from_place_id": str(places["Panjim"].id), "to_place_id": str(places["Vagator"].id)}

    r = await client.post(
        "/v1/routes/preview", json=ends | {"checkpoint_ids": via}, headers=headers
    )
    assert (r.json()["ride_minutes"], r.json()["distance_km"]) == (70, 21.3)

    body = trip_body(places, "Panjim", "Vagator", checkpoint_ids=via)
    trip = (await client.post("/v1/trips", json=body, headers=headers)).json()
    assert [c["name"] for c in trip["checkpoints"]] == ["Calangute", "Anjuna"]
    assert (trip["drive_minutes"], trip["ride_minutes"], trip["route_polyline"]) == (55, 70, "abc")
    took = datetime.fromisoformat(trip["arrives_at"]) - datetime.fromisoformat(trip["departs_at"])
    assert took == timedelta(minutes=70)

    url = f"/v1/trips/{trip['id']}"
    trip = (await client.patch(url, json={"checkpoint_ids": via[:1]}, headers=headers)).json()
    assert ([c["name"] for c in trip["checkpoints"]], trip["ride_minutes"]) == (["Calangute"], 60)
    calls = len(fake.calls)
    await client.patch(url, json={"passenger_seats": 3}, headers=headers)
    assert len(fake.calls) == calls  # the route did not change


async def test_trip_posts_without_a_route(
    client: AsyncClient, session: AsyncSession, login: Login, router: RouterSlot
) -> None:
    class Down:
        async def route(self, points: Sequence[LatLng]) -> Route | None:
            raise httpx.ConnectError("down")

    router.current = Down()
    places, headers = await add_places(session), await login()
    body = trip_body(places, "Panjim", "Vagator")
    r = await client.post("/v1/trips", json=body, headers=headers)
    assert (r.status_code, r.json()["arrives_at"], r.json()["ride_minutes"]) == (201, None, None)
    ends = {k: body[k] for k in ("from_place_id", "to_place_id")}
    r = await client.post("/v1/routes/preview", json=ends, headers=headers)
    assert (r.status_code, r.json()["code"]) == (503, "route_unavailable")


async def test_checkpoint_rules(client: AsyncClient, session: AsyncSession, login: Login) -> None:
    places, headers = await add_places(session), await login()
    for ids, code in (
        ([str(places["Anjuna"].id)] * 6, "too_many_checkpoints"),
        ([str(uuid.uuid4())], "not_found"),
    ):
        body = trip_body(places, "Panjim", "Vagator", checkpoint_ids=ids)
        r = await client.post("/v1/trips", json=body, headers=headers)
        assert r.json()["code"] == code


async def test_search_matches_checkpoints_in_driving_order(
    client: AsyncClient, session: AsyncSession, login: Login
) -> None:
    places, headers = await add_places(session), await login()
    via = [str(places["Candolim"].id), str(places["Anjuna"].id)]
    body = trip_body(places, "Panjim", "Vagator", checkpoint_ids=via)
    await client.post("/v1/trips", json=body, headers=headers)

    async def found(frm: str, to: str) -> int:
        params = {"from_place_id": str(places[frm].id), "to_place_id": str(places[to].id)}
        params |= {"radius_km": "1"}
        return len((await client.get("/v1/trips", params=params, headers=headers)).json())

    assert await found("Panjim", "Vagator") == 1
    assert await found("Candolim", "Anjuna") == 1
    assert await found("Candolim", "Vagator") == 1
    assert await found("Anjuna", "Candolim") == 0  # the cab drives the other way
    assert await found("Vagator", "Panjim") == 0
    assert await found("Margao", "Vagator") == 0


async def test_start_ride(
    client: AsyncClient,
    session: AsyncSession,
    login: Login,
    router: RouterSlot,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    router.current = FakeRouter()
    places = await add_places(session)
    host, rider = await login(name="Pranav R"), await login("+919800000002")
    body = trip_body(places, "Panjim", "Vagator")
    url = f"/v1/trips/{(await client.post('/v1/trips', json=body, headers=host)).json()['id']}"
    assert (await client.post(f"{url}/start", headers=rider)).status_code == 403
    r = await client.post(f"{url}/start", headers=host)
    assert (r.status_code, r.json()["code"]) == (409, "too_early")

    monkeypatch.setattr(get_settings(), "start_early_minutes", 3 * 24 * 60)
    first = (await client.post(f"{url}/start", headers=host)).json()
    took = datetime.fromisoformat(first["arrives_at"]) - datetime.fromisoformat(first["started_at"])
    assert took == timedelta(minutes=50)
    again = (await client.post(f"{url}/start", headers=host)).json()
    assert again["started_at"] == first["started_at"]
    # A cab that has left cannot be found or joined.
    assert (await client.get("/v1/trips", headers=rider)).json() == []
    r = await client.post(f"{url}/requests", json={}, headers=rider)
    assert r.json()["code"] == "trip_closed"


async def test_no_two_trips_at_the_same_time(
    client: AsyncClient, session: AsyncSession, login: Login
) -> None:
    places = await add_places(session)
    a, b, rider = [await login(f"+91980000000{n}") for n in (1, 2, 3)]

    async def post(headers: dict[str, str], start: str, joining: str = "instant") -> httpx.Response:
        body = trip_body(places, "Panjim", "Vagator", window_start=start, joining=joining)
        return await client.post("/v1/trips", json=body, headers=headers)

    async def join(trip: httpx.Response) -> httpx.Response:
        return await client.post(f"/v1/trips/{trip.json()['id']}/requests", json={}, headers=rider)

    six = await post(a, "18:00")
    assert (await post(a, "18:30")).json()["code"] == "time_clash"
    assert (await post(a, "19:00")).status_code == 201  # unknown rides count as 60 minutes

    asks = await post(b, "18:30", "approval")
    pending = await join(asks)
    assert pending.status_code == 201  # asking is fine until a seat is taken
    assert (await join(six)).status_code == 201
    r = await client.patch(
        f"/v1/requests/{pending.json()['id']}", json={"status": "accepted"}, headers=b
    )
    assert (r.status_code, r.json()["code"]) == (409, "time_clash")

    # Giving up the seat frees that time again.
    await client.delete(f"/v1/trips/{six.json()['id']}/membership", headers=rider)
    r = await client.patch(
        f"/v1/requests/{pending.json()['id']}", json={"status": "accepted"}, headers=b
    )
    assert r.status_code == 200


async def test_osrm_reply_is_parsed(monkeypatch: pytest.MonkeyPatch) -> None:
    seen: list[str] = []

    def reply(request: httpx.Request) -> httpx.Response:
        seen.append(request.url.path)
        route = {"duration": 683.7, "distance": 7624.3, "geometry": "xyz"}
        return httpx.Response(200, json={"code": "Ok", "routes": [route]})

    real = httpx.AsyncClient
    monkeypatch.setattr(
        httpx, "AsyncClient", lambda **kw: real(transport=httpx.MockTransport(reply), **kw)
    )
    found = await OsrmRouter("https://osrm.test").route(
        [LatLng(18.559, 73.7845), LatLng(18.6, 73.7)]
    )
    assert found == Route(12, 7624, "xyz")
    assert seen == ["/route/v1/driving/73.7845,18.5590;73.7000,18.6000"]
