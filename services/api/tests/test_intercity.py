"""Rides between cities (YAL-075). Distances and times are what OSRM really answered for these
routes on 2026-12-23."""

from collections.abc import Sequence
from datetime import datetime, timedelta

import httpx
import pytest
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Place
from app.services.cities import cities, find_cities
from app.services.geo import LatLng, distance_km
from app.services.geocoder import PhotonGeocoder
from app.services.ride import ride_minutes
from app.services.router import OsrmRouter, Route
from tests.conftest import GeocoderSlot, Login, RouterSlot
from tests.factories import add_place
from tests.test_trips import TOMORROW, trip_body

SPOTS = {
    "Pune": (18.5204, 73.8567),
    "Hinjewadi": (18.5913, 73.7389),  # 15 km from the centre of Pune
    "Lonavala": (18.7546, 73.4062),
    "Mumbai": (19.0760, 72.8777),
    "Andheri": (19.1197, 72.8464),  # 6 km from the centre of Mumbai
    "Nashik": (19.9975, 73.7898),
    "Bengaluru": (12.9716, 77.5946),
    "Mysuru": (12.2958, 76.6394),
    "Delhi": (28.6139, 77.2090),
    "Gurugram": (28.4595, 77.0266),
    "Jaipur": (26.9124, 75.7873),
    "Agra": (27.1767, 78.0081),
    "Hyderabad": (17.3850, 78.4867),
    "Vijayawada": (16.5062, 80.6480),
    "Chennai": (13.0827, 80.2707),
}


async def add_cities(session: AsyncSession) -> dict[str, Place]:
    out = {
        name: await add_place(session, name, name, name, lat, lng)
        for name, (lat, lng) in SPOTS.items()
    }
    await session.commit()
    return out


class Drives:
    """Always answers with the given driving time."""

    def __init__(self, minutes: int, metres: int = 147_000) -> None:
        self.answer = Route(minutes, metres, "abc")

    async def route(self, points: Sequence[LatLng]) -> Route | None:
        return self.answer


@pytest.mark.parametrize(
    ("route", "driving", "shown"),
    [
        ("Baner to Hinjewadi", 14, 30),
        ("across Pune", 45, 60),
        ("exactly one hour", 60, 75),
        ("Pune to Mumbai", 123, 165),
        ("Bengaluru to Mysuru", 119, 160),
        ("Pune to Nashik", 167, 225),
        ("Delhi to Agra", 153, 205),
        ("Delhi to Jaipur", 217, 295),
        ("Hyderabad to Vijayawada", 218, 300),
        ("Bengaluru to Chennai", 242, 330),
        ("Pune to Panjim", 357, 490),
        ("Delhi to Bengaluru", 1454, 2030),
    ],
)
def test_long_rides_get_more_extra_time(route: str, driving: int, shown: int) -> None:
    assert ride_minutes(driving) == shown, route


@pytest.mark.parametrize(
    ("frm", "to", "found"),
    [
        ("Pune", "Mumbai", True),
        ("Hinjewadi", "Mumbai", True),  # both ends may be anywhere in the city
        ("Hinjewadi", "Andheri", True),
        ("Lonavala", "Mumbai", True),  # gets in at the checkpoint
        ("Pune", "Lonavala", True),  # gets out at the checkpoint
        ("Mumbai", "Pune", False),  # the other way
        ("Mumbai", "Lonavala", False),
        ("Pune", "Nashik", False),
        ("Nashik", "Mumbai", False),
        ("Delhi", "Mumbai", False),
    ],
)
async def test_who_finds_a_pune_to_mumbai_ride(
    client: AsyncClient, session: AsyncSession, login: Login, frm: str, to: str, found: bool
) -> None:
    places, headers = await add_cities(session), await login()
    via = [str(places["Lonavala"].id)]
    body = trip_body(places, "Pune", "Mumbai", checkpoint_ids=via)
    assert (await client.post("/v1/trips", json=body, headers=headers)).status_code == 201
    params = {"from_place_id": str(places[frm].id), "to_place_id": str(places[to].id)}
    r = await client.get("/v1/trips", params=params, headers=headers)
    assert len(r.json()) == found


async def test_a_chosen_radius_is_kept_between_cities(
    client: AsyncClient, session: AsyncSession, login: Login
) -> None:
    places, headers = await add_cities(session), await login()
    await client.post("/v1/trips", json=trip_body(places, "Pune", "Mumbai"), headers=headers)

    async def found(**params: object) -> int:
        ends = {
            "from_place_id": str(places["Hinjewadi"].id),
            "to_place_id": str(places["Mumbai"].id),
        }
        r = await client.get("/v1/trips", params={**ends, **params}, headers=headers)
        return len(r.json())

    assert await found() == 1
    assert await found(from_radius_km=5) == 0
    assert await found(radius_km=5) == 0
    # From a GPS position too, and inside one city the search stays narrow.
    near = {"from_near": "18.5913,73.7389", "to_near": "19.0760,72.8777"}
    r = await client.get("/v1/trips", params=near, headers=headers)
    assert len(r.json()) == 1
    r = await client.get("/v1/trips", params={"from_near": "18.5913,73.7389"}, headers=headers)
    assert r.json() == []


async def test_night_ride_arrives_the_next_day(
    client: AsyncClient, session: AsyncSession, login: Login, router: RouterSlot
) -> None:
    router.current = Drives(242, 326_000)
    places, headers = await add_cities(session), await login()
    body = trip_body(places, "Bengaluru", "Chennai", window_start="22:30")
    trip = (await client.post("/v1/trips", json=body, headers=headers)).json()
    leaves, arrives = (datetime.fromisoformat(trip[k]) for k in ("departs_at", "arrives_at"))
    assert (arrives.hour, arrives.minute) == (4, 0)
    assert arrives.date() == leaves.date() + timedelta(days=1)
    assert trip["distance_km"] == 326


async def test_long_ride_blocks_the_whole_time_even_days_later(
    client: AsyncClient, session: AsyncSession, login: Login, router: RouterSlot
) -> None:
    """Delhi to Bengaluru is on the road for almost 34 hours, longer than one day."""
    router.current = Drives(1454, 2_027_000)
    places, headers = await add_cities(session), await login()
    first = trip_body(places, "Delhi", "Bengaluru", window_start="06:00")
    assert (await client.post("/v1/trips", json=first, headers=headers)).status_code == 201
    router.current = Drives(20)

    async def post(days: int, start: str) -> int:
        day = (datetime.fromisoformat(TOMORROW) + timedelta(days=days)).date().isoformat()
        body = trip_body(places, "Delhi", "Gurugram", depart_date=day, window_start=start)
        return (await client.post("/v1/trips", json=body, headers=headers)).status_code

    assert await post(0, "20:00") == 409
    assert await post(1, "08:00") == 409  # 26 hours after leaving, still driving
    assert await post(1, "17:00") == 201  # arrived at 15:50


async def test_start_and_destination_must_differ(
    client: AsyncClient, session: AsyncSession, login: Login
) -> None:
    places, headers = await add_cities(session), await login()
    r = await client.post("/v1/trips", json=trip_body(places, "Pune", "Pune"), headers=headers)
    assert (r.status_code, r.json()["code"]) == (422, "same_place")
    body = trip_body(places, "Pune", "Mumbai")
    trip = (await client.post("/v1/trips", json=body, headers=headers)).json()
    r = await client.patch(
        f"/v1/trips/{trip['id']}",
        json={"to_place_id": str(places["Pune"].id)},
        headers=headers,
    )
    assert r.json()["code"] == "same_place"
    r = await client.get(f"/v1/trips/{trip['id']}", headers=headers)
    assert r.json()["to_place"]["name"] == "Mumbai"  # nothing changed


@pytest.mark.parametrize(
    ("gaps", "ok"), [([2, 30], True), ([2, 4_900], True), ([2, 499_529], False)]
)
async def test_no_road_to_an_island(
    monkeypatch: pytest.MonkeyPatch, gaps: list[int], ok: bool
) -> None:
    """Asked for Chennai to Port Blair, the real server drove to a road 500 km away."""

    def reply(_: httpx.Request) -> httpx.Response:
        route = {"duration": 600, "distance": 9000, "geometry": "xyz"}
        points = [{"distance": gap} for gap in gaps]
        return httpx.Response(200, json={"code": "Ok", "routes": [route], "waypoints": points})

    real = httpx.AsyncClient
    monkeypatch.setattr(
        httpx, "AsyncClient", lambda **kw: real(transport=httpx.MockTransport(reply), **kw)
    )
    found = await OsrmRouter("https://osrm.test").route([LatLng(13.08, 80.27), LatLng(11.6, 92.7)])
    assert (found is not None) == ok


@pytest.mark.parametrize(
    ("typed", "city"),
    [
        ("Mumbai", "Mumbai"),
        ("mumb", "Mumbai"),
        ("  PUNE ", "Pune"),
        ("Bangalore", "Bengaluru"),
        ("Mysore", "Mysuru"),
        ("Gurgaon", "Gurugram"),
        ("Delhi", "New Delhi"),
        ("Bombay", "Mumbai"),
        ("Trivandrum", "Thiruvananthapuram"),
        ("Vizag", "Visakhapatnam"),
        ("jaip", "Jaipur"),
        ("Navi Mumbai", "Navi Mumbai"),
        ("Kolkata", "Kolkata"),
        ("Pondicherry", "Puducherry"),
        ("पुणे", "Pune"),
        ("मुंबई", "Mumbai"),
        ("दिल्ली", "New Delhi"),
    ],
)
async def test_cities_are_found_even_when_the_place_search_is_down(
    client: AsyncClient, login: Login, geocoder: GeocoderSlot, typed: str, city: str
) -> None:
    class Down:
        async def search(self, q: str, near: object, limit: int) -> list[object]:
            raise httpx.ConnectTimeout("busy")

    geocoder.current = Down()  # type: ignore[assignment]
    r = await client.get("/v1/places/search", params={"q": typed}, headers=await login())
    assert r.status_code == 200
    assert (r.json()[0]["name"], r.json()[0]["timezone"]) == (city, "Asia/Kolkata")


def test_the_closest_city_wins_a_tie_but_an_exact_name_wins_first() -> None:
    kochi, jaipur = LatLng(9.93, 76.26), LatLng(26.91, 75.79)
    assert find_cities("ko", kochi)[0].place.name == "Kochi"
    assert find_cities("ko", jaipur)[0].place.name == "Kota"
    assert find_cities("Kota", kochi)[0].place.name == "Kota"
    assert find_cities("k") == [] and find_cities("  ") == [] and find_cities("zzz") == []


def test_city_list_is_sound() -> None:
    known = cities()
    assert len(known) >= 130
    names = [n for c in known for n in c.names]
    assert len(names) == len(set(names)), "a name leads to two cities"
    for c in known:
        assert 6 < c.place.lat < 37 and 68 < c.place.lng < 98, c.place.name
    at = {c.place.name: LatLng(c.place.lat, c.place.lng) for c in known}
    for name in ("Pune", "Mumbai", "Bengaluru", "Jaipur", "Hyderabad", "Chennai", "Agra"):
        assert distance_km(at[name], LatLng(*SPOTS[name])) < 15, name


async def test_our_own_place_stands_in_for_the_same_city(
    client: AsyncClient, session: AsyncSession, login: Login
) -> None:
    """Panjim is in our list under its older name; showing Panaji too would split the trips."""
    await add_place(session, "Panjim", "Panjim, Goa", "Goa", 15.4909, 73.8278)
    await add_place(session, "Pune Airport", "Lohegaon, Pune", "Pune", 18.5793, 73.9089)
    await session.commit()
    headers = await login()

    async def names(q: str) -> list[str]:
        r = await client.get("/v1/places/search", params={"q": q}, headers=headers)
        return [p["name"] for p in r.json()]

    assert await names("panjim") == ["Panjim"]
    assert (await names("pan"))[0] == "Panjim" and "Panaji" not in await names("pan")
    assert await names("pune") == ["Pune", "Pune Airport"]


@pytest.mark.parametrize(
    ("answers", "calls", "works"),
    [([200], 1, True), ([503, 200], 2, True), ([503, 503], 2, False), ([400, 200], 1, False)],
)
async def test_place_search_tries_once_more_when_busy(
    monkeypatch: pytest.MonkeyPatch, answers: list[int], calls: int, works: bool
) -> None:
    left, asked = list(answers), []

    def reply(request: httpx.Request) -> httpx.Response:
        asked.append(request)
        return httpx.Response(left.pop(0), json={"features": []})

    real = httpx.AsyncClient
    monkeypatch.setattr(
        httpx, "AsyncClient", lambda **kw: real(transport=httpx.MockTransport(reply), **kw)
    )
    monkeypatch.setattr("app.services.geocoder.RETRY_AFTER", 0)
    search = PhotonGeocoder("https://photon.test").search("dadar", None, 5)
    if works:
        assert await search == []
    else:
        with pytest.raises(httpx.HTTPStatusError):
            await search
    assert len(asked) == calls
