"""Rides in the host's own car, with a price per seat (YAL-076)."""

from datetime import datetime, timedelta

import pytest
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.models import Place
from app.services.own_car import fair_price
from tests.conftest import Login, RouterSlot
from tests.test_intercity import Drives, add_cities
from tests.test_trips import TOMORROW, trip_body

Json = dict[str, object]
HOST, RIDER, VIEWER = "+919800000011", "+919800000012", "+919800000013"


def car_body(places: dict[str, Place], **extra: object) -> Json:
    base: Json = {
        "ride_type": "own_car",
        "passenger_seats": 3,
        "cost_per_person": 300,
        "vehicle": "White Swift",
        "car_confirmed": True,
    }
    return trip_body(places, "Pune", "Mumbai", **{**base, **extra})


@pytest.fixture
async def places(session: AsyncSession, router: RouterSlot) -> dict[str, Place]:
    router.current = Drives(123, 147_000)  # the real road from Pune to Mumbai
    return await add_cities(session)


@pytest.mark.parametrize(
    ("km", "seats", "most"),
    [
        (147, 1, 550),  # 25% of 2205
        (147, 2, 550),  # 25% each, 50% together
        (147, 3, 365),  # 50% split three ways
        (147, 4, 275),
        (147, 6, 180),
        (143, 2, 535),
        (285, 3, 710),
        (2027, 3, 5065),
        (10, 2, 35),
        (1, 6, 0),
        (0, 1, 0),
    ],
)
def test_price_never_passes_the_legal_share(km: int, seats: int, most: int) -> None:
    price = fair_price(km * 1000, seats)
    assert price.most == most
    assert 0 <= price.suggested <= most
    cost = km * get_settings().car_cost_per_km
    assert price.most <= cost * 0.25
    assert price.most * seats <= cost * 0.5


async def test_post_and_read(client: AsyncClient, login: Login, places: dict[str, Place]) -> None:
    host, rider = await login(HOST), await login(RIDER)
    r = await client.post("/v1/trips", json=car_body(places), headers=host)
    assert r.status_code == 201, r.text
    trip = r.json()
    assert (trip["ride_type"], trip["vehicle"], trip["cost_per_person"]) == (
        "own_car",
        "White Swift",
        300,
    )
    assert trip["tag"] == "Own car"
    assert (await client.get("/v1/me", headers=host)).json()["car_confirmed_at"] is not None
    assert (await client.get("/v1/me", headers=rider)).json()["car_confirmed_at"] is None

    cab = trip_body(places, "Pune", "Mumbai")
    assert (await client.post("/v1/trips", json=cab, headers=rider)).json()["ride_type"] == "cab"

    async def kinds(**params: str) -> set[str]:
        r = await client.get("/v1/trips", params=params, headers=await login(VIEWER))
        return {t["ride_type"] for t in r.json()}

    assert await kinds() == {"cab", "own_car"}  # one search serves both
    assert await kinds(ride_type="own_car") == {"own_car"}
    assert await kinds(ride_type="cab") == {"cab"}


@pytest.mark.parametrize(
    ("change", "code"),
    [
        ({"cost_per_person": None}, "price_required"),
        ({"cost_per_person": 366}, "price_too_high"),
        ({"cost_per_person": 365}, None),
        ({"cost_per_person": 0}, None),  # free is fine
        ({"passenger_seats": 1, "cost_per_person": 550}, None),
        ({"passenger_seats": 6, "cost_per_person": 181}, "price_too_high"),
        ({"passenger_seats": 6, "cost_per_person": 180}, None),
        ({"car_confirmed": False}, "confirm_car"),
        ({"ride_type": "cab", "passenger_seats": 4}, "too_many_seats"),
        ({"ride_type": "cab", "cost_per_person": 5000}, None),  # a fare estimate, not a price
        ({"ride_type": "cab", "cost_per_person": None}, None),
    ],
)
async def test_rules_when_posting(
    client: AsyncClient, login: Login, places: dict[str, Place], change: Json, code: str | None
) -> None:
    r = await client.post("/v1/trips", json=car_body(places, **change), headers=await login())
    assert (r.json().get("code"), r.status_code) == (code, 422 if code else 201)


@pytest.mark.parametrize(
    "bad",
    [
        {"cost_per_person": -1},
        {"cost_per_person": 3_000_000_000},  # used to break the database column
        {"passenger_seats": 7},
        {"passenger_seats": 0},
        {"ride_type": "bus"},
        {"vehicle": "x" * 41},
    ],
)
async def test_nonsense_is_refused(
    client: AsyncClient, login: Login, places: dict[str, Place], bad: Json
) -> None:
    r = await client.post("/v1/trips", json=car_body(places, **bad), headers=await login())
    assert r.status_code == 422


async def test_price_without_a_route_uses_the_straight_line(
    client: AsyncClient, login: Login, places: dict[str, Place], router: RouterSlot
) -> None:
    router.current = None
    host = await login()
    high = car_body(places, cost_per_person=900)
    assert (await client.post("/v1/trips", json=high, headers=host)).json()["code"] == (
        "price_too_high"
    )
    assert (await client.post("/v1/trips", json=car_body(places), headers=host)).status_code == 201


async def test_editing_keeps_the_price_fair(
    client: AsyncClient, login: Login, places: dict[str, Place], router: RouterSlot
) -> None:
    host, rider = await login(HOST), await login(RIDER)
    body = car_body(places, cost_per_person=365, joining="instant")
    url = f"/v1/trips/{(await client.post('/v1/trips', json=body, headers=host)).json()['id']}"

    async def edit(**change: object) -> str | int:
        r = await client.patch(url, json=change, headers=host)
        return r.json().get("code") or r.status_code

    assert await edit(passenger_seats=4) == "price_too_high"  # more people, smaller share
    assert await edit(passenger_seats=4, cost_per_person=270) == 200
    router.current = Drives(60, 65_000)
    assert await edit(to_place_id=str(places["Lonavala"].id)) == "price_too_high"
    router.current = Drives(123, 147_000)
    assert await edit(cost_per_person=None) == "price_required"
    assert await edit(cost_per_person=250) == 200
    assert await edit(vehicle="Red Nexon") == 200

    assert (await client.post(f"{url}/requests", json={}, headers=rider)).status_code == 201
    assert await edit(cost_per_person=260) == "price_raised"
    assert await edit(cost_per_person=200) == 200
    now = (await client.get(url, headers=rider)).json()
    assert (now["cost_per_person"], now["vehicle"], now["passenger_seats"]) == (200, "Red Nexon", 4)


async def test_fourteen_drives_in_seven_days(
    client: AsyncClient,
    login: Login,
    places: dict[str, Place],
    router: RouterSlot,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr(get_settings(), "own_car_weekly_rides", 3)
    router.current = Drives(20, 15_000)
    host = await login()

    async def drive(day: int, kind: str = "own_car") -> int:
        date = (datetime.fromisoformat(TOMORROW) + timedelta(days=day)).date().isoformat()
        body = car_body(places, depart_date=date, cost_per_person=0, ride_type=kind)
        return (await client.post("/v1/trips", json=body, headers=host)).status_code

    assert [await drive(d) for d in (0, 2, 6)] == [201, 201, 201]
    assert await drive(4) == 409  # a fourth between them
    assert await drive(4, "cab") == 201  # cabs do not count
    assert await drive(7) == 201  # exactly a week after the first


async def test_can_be_switched_off(
    client: AsyncClient,
    login: Login,
    places: dict[str, Place],
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr(get_settings(), "own_car_enabled", False)
    r = await client.post("/v1/trips", json=car_body(places), headers=await login())
    assert r.json()["code"] == "own_car_off"


async def test_preview_suggests_a_price(
    client: AsyncClient, login: Login, places: dict[str, Place]
) -> None:
    ends = {k: str(places[v].id) for k, v in (("from_place_id", "Pune"), ("to_place_id", "Mumbai"))}
    r = await client.post("/v1/routes/preview", json={**ends, "seats": 3}, headers=await login())
    assert (r.json()["suggested_price"], r.json()["max_price"]) == (290, 365)


async def test_share_page_says_it_is_a_car(
    client: AsyncClient, login: Login, places: dict[str, Place]
) -> None:
    trip = (await client.post("/v1/trips", json=car_body(places), headers=await login())).json()
    page = (await client.get(f"/t/{trip['id']}")).text
    assert "Ride from Pune" in page and "own car" in page and "₹300" in page
