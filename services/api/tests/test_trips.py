from datetime import date, timedelta

from httpx import AsyncClient
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Place
from tests.conftest import Login
from tests.factories import add_place, add_places

TOMORROW = (date.today() + timedelta(days=1)).isoformat()


def trip_body(
    places: dict[str, Place], frm: str, to: str, **overrides: object
) -> dict[str, object]:
    body: dict[str, object] = {
        "from_place_id": str(places[frm].id),
        "to_place_id": str(places[to].id),
        "depart_date": TOMORROW,
        "window_start": "18:00",
    }
    body.update(overrides)
    return body


async def test_post_trip_applies_spec_defaults(
    client: AsyncClient, session: AsyncSession, login: Login
) -> None:
    places = await add_places(session)
    headers = await login(name="Pranav R")
    r = await client.post(
        "/v1/trips", json=trip_body(places, "Panjim", "Vagator", passenger_seats=2), headers=headers
    )
    assert r.status_code == 201, r.text
    trip = r.json()
    assert trip["title"] == "Trip to Vagator"
    assert trip["tag"] == "Cab trip"
    assert trip["pickup"] == "Panjim"
    # YAL-B03: seats count passengers only; the host is never a seat.
    assert (trip["passenger_seats"], trip["seats_taken"], trip["seats_left"]) == (2, 0, 2)
    assert trip["joining"] == "approval"
    assert trip["females_only"] is False
    assert trip["host"]["name"] == "Pranav R"


async def test_trip_detail_lists_host_first(
    client: AsyncClient, session: AsyncSession, login: Login
) -> None:
    places = await add_places(session)
    headers = await login(name="Pranav R")
    trip = (
        await client.post("/v1/trips", json=trip_body(places, "Panjim", "Vagator"), headers=headers)
    ).json()
    r = await client.get(f"/v1/trips/{trip['id']}", headers=headers)
    assert r.status_code == 200
    assert [t["name"] for t in r.json()["travellers"]] == ["Pranav R"]


async def test_post_trip_validation(
    client: AsyncClient, session: AsyncSession, login: Login
) -> None:
    places = await add_places(session)
    headers = await login()
    for bad in ({"passenger_seats": 4}, {"passenger_seats": 0}, {"window_minutes": 45}):
        r = await client.post(
            "/v1/trips", json=trip_body(places, "Panjim", "Vagator", **bad), headers=headers
        )
        assert r.status_code == 422, bad
    yesterday = (date.today() - timedelta(days=1)).isoformat()
    r = await client.post(
        "/v1/trips",
        json=trip_body(places, "Panjim", "Vagator", depart_date=yesterday),
        headers=headers,
    )
    assert r.status_code == 400
    assert r.json()["code"] == "past_date"


async def test_filters_combine_with_and(
    client: AsyncClient, session: AsyncSession, login: Login
) -> None:
    places = await add_places(session)
    headers = await login()
    for frm, to, start in [
        ("Panjim", "Vagator", "16:00"),
        ("Margao", "Gokarna", "07:00"),
        ("Panjim", "Anjuna", "19:00"),
    ]:
        await client.post(
            "/v1/trips", json=trip_body(places, frm, to, window_start=start), headers=headers
        )

    async def titles(**params: object) -> list[str]:
        r = await client.get("/v1/trips", params=params, headers=headers)
        return [t["title"] for t in r.json()]

    assert len(await titles()) == 3
    assert await titles(to="vag") == ["Trip to Vagator"]
    assert await titles(**{"from": "PANJIM"}) == ["Trip to Vagator", "Trip to Anjuna"]
    assert await titles(**{"from": "Current location"}) != []
    assert await titles(**{"from": "panjim", "time_min": 17 * 60}) == ["Trip to Vagator"]
    assert await titles(**{"from": "panjim", "time_min": 20 * 60}) == ["Trip to Anjuna"]
    assert await titles(to="hampi") == []


async def test_save_and_unsave(client: AsyncClient, session: AsyncSession, login: Login) -> None:
    places = await add_places(session)
    headers = await login()
    trip = (
        await client.post("/v1/trips", json=trip_body(places, "Panjim", "Vagator"), headers=headers)
    ).json()
    assert (await client.put(f"/v1/trips/{trip['id']}/save", headers=headers)).status_code == 204
    assert (await client.put(f"/v1/trips/{trip['id']}/save", headers=headers)).status_code == 204
    assert (await client.delete(f"/v1/trips/{trip['id']}/save", headers=headers)).status_code == 204


async def test_unknown_trip_is_404(client: AsyncClient, login: Login) -> None:
    r = await client.get("/v1/trips/00000000-0000-0000-0000-000000000000", headers=await login())
    assert r.status_code == 404


async def test_time_filter_wraps_past_midnight(
    client: AsyncClient, session: AsyncSession, login: Login
) -> None:
    """YAL-B01: an 11:30 PM filter must find a 12:00 AM concert ride back."""
    places = await add_places(session)
    headers = await login()
    await client.post(
        "/v1/trips",
        json=trip_body(places, "Vagator", "Panjim", window_start="00:00"),
        headers=headers,
    )
    r = await client.get("/v1/trips", params={"time_min": 23 * 60 + 30}, headers=headers)
    assert [t["title"] for t in r.json()] == ["Trip to Panjim"]
    r = await client.get("/v1/trips", params={"time_min": 22 * 60 + 30}, headers=headers)
    assert r.json() == []


async def test_place_filters_match_by_distance(
    client: AsyncClient, session: AsyncSession, login: Login
) -> None:
    """YAL-B02: Candolim is ~3 km from Calangute; text matching can never connect them."""
    places = await add_places(session)
    headers = await login()
    await client.post("/v1/trips", json=trip_body(places, "Calangute", "Panjim"), headers=headers)
    await client.post(
        "/v1/trips",
        json=trip_body(places, "Margao", "Panjim", window_start="21:00"),
        headers=headers,
    )

    async def titles_from(**params: object) -> list[str]:
        r = await client.get("/v1/trips", params=params, headers=headers)
        return sorted(f"{t['from_place']['name']}->{t['to_place']['name']}" for t in r.json())

    candolim = str(places["Candolim"].id)
    assert await titles_from(from_place_id=candolim) == ["Calangute->Panjim"]
    assert await titles_from(from_place_id=candolim, radius_km=1) == []
    # "Current location using GPS": standing in Margao.
    assert await titles_from(from_near="15.2832,73.9862") == ["Margao->Panjim"]
    assert await titles_from(to_near="15.49,73.83") == ["Calangute->Panjim", "Margao->Panjim"]


async def test_start_and_end_radius_are_separate(
    client: AsyncClient, session: AsyncSession, login: Login
) -> None:
    """A rider can search "start within 5 km of me, end within 1 km of where I go"."""
    places = await add_places(session)
    headers = await login()
    await client.post("/v1/trips", json=trip_body(places, "Calangute", "Panjim"), headers=headers)

    async def found(**params: object) -> int:
        r = await client.get("/v1/trips", params=params, headers=headers)
        assert r.status_code == 200, r.text
        return len(r.json())

    candolim, panjim = str(places["Candolim"].id), str(places["Panjim"].id)
    # Candolim is ~3 km from Calangute: a 5 km start radius finds it, 1 km does not.
    assert await found(from_place_id=candolim, from_radius_km=5) == 1
    assert await found(from_place_id=candolim, from_radius_km=1) == 0
    # The end radius is independent of the start radius.
    assert (
        await found(from_place_id=candolim, from_radius_km=5, to_place_id=panjim, to_radius_km=1)
        == 1
    )
    assert (
        await found(from_place_id=candolim, from_radius_km=1, to_place_id=panjim, to_radius_km=50)
        == 0
    )
    # The old single radius still applies to whichever side has no radius of its own.
    assert await found(from_place_id=candolim, radius_km=1, from_radius_km=5) == 1
    r = await client.get("/v1/trips", params={"from_radius_km": 0}, headers=headers)
    assert r.status_code == 422


async def test_departure_is_stored_in_the_pickup_timezone(
    client: AsyncClient, session: AsyncSession, login: Login
) -> None:
    """YAL-B04 / ADR 0006: local 18:00 in Dubai is 14:00 UTC; the API answers in local time."""
    places = await add_places(session)
    places["Dubai Marina"] = await add_place(
        session, "Dubai Marina", "Dubai Marina, Dubai", "Dubai", 25.0805, 55.1403, "Asia/Dubai"
    )
    await session.commit()
    headers = await login()
    trip = (
        await client.post(
            "/v1/trips", json=trip_body(places, "Dubai Marina", "Panjim"), headers=headers
        )
    ).json()
    assert trip["timezone"] == "Asia/Dubai"
    assert trip["departs_at"] == f"{TOMORROW}T18:00:00+04:00"
    assert trip["window_ends_at"] == f"{TOMORROW}T18:30:00+04:00"
    # The time filter works on local clock time at the pickup.
    r = await client.get("/v1/trips", params={"time_min": 18 * 60}, headers=headers)
    assert [t["title"] for t in r.json()] == ["Trip to Panjim"]


async def test_past_trips_are_hidden_and_date_filters(
    client: AsyncClient, session: AsyncSession, login: Login
) -> None:
    """YAL-B05: trips that already left never show; `date` filters by local day."""
    places = await add_places(session)
    headers = await login()
    in_two_days = (date.today() + timedelta(days=2)).isoformat()
    await client.post("/v1/trips", json=trip_body(places, "Panjim", "Vagator"), headers=headers)
    await client.post(
        "/v1/trips",
        json=trip_body(places, "Panjim", "Anjuna", depart_date=in_two_days),
        headers=headers,
    )
    # A trip that left an hour ago (inserted directly; the API refuses past dates).
    await session.execute(
        text(
            "UPDATE trips SET departs_at = now() - interval '1 hour' "
            "WHERE title = 'Trip to Anjuna'"
        )
    )
    await session.commit()

    async def titles(**params: object) -> list[str]:
        r = await client.get("/v1/trips", params=params, headers=headers)
        return [t["title"] for t in r.json()]

    assert await titles() == ["Trip to Vagator"]
    assert await titles(date=TOMORROW) == ["Trip to Vagator"]
    assert await titles(date=in_two_days) == []
