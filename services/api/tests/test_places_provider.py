"""Place search backed by a maps provider (GAP-14). The provider is faked at its boundary;
assertions are on our API and database."""

import httpx
import pytest
from httpx import AsyncClient
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Place
from app.services.geo import LatLng
from app.services.geocoder import PhotonGeocoder, ProviderPlace
from tests.conftest import GeocoderSlot, Login
from tests.factories import add_places

BANER = ProviderPlace(
    ref="osm:N:6616602606",
    name="Baner",
    address="Baner, Pune, Maharashtra, India",
    city="Pune",
    lat=18.5589937,
    lng=73.7845232,
)


class FakeGeocoder:
    def __init__(self, results: list[ProviderPlace]) -> None:
        self.results, self.calls = results, 0

    async def search(self, q: str, near: object, limit: int) -> list[ProviderPlace]:
        self.calls += 1
        return [p for p in self.results if q.lower() in p.name.lower()][:limit]


async def test_provider_places_are_saved_with_id_and_timezone(
    client: AsyncClient, session: AsyncSession, login: Login, geocoder: GeocoderSlot
) -> None:
    geocoder.current = FakeGeocoder([BANER])
    headers = await login()
    r = await client.get("/v1/places/search", params={"q": "Baner"}, headers=headers)
    [place] = r.json()
    assert (place["name"], place["city"], place["timezone"]) == ("Baner", "Pune", "Asia/Kolkata")
    assert abs(place["lat"] - 18.5589937) < 1e-6

    # Saved once: searching again returns the same id and does not duplicate the row.
    again = (await client.get("/v1/places/search", params={"q": "Baner"}, headers=headers)).json()
    assert again[0]["id"] == place["id"]
    count = await session.scalar(
        select(func.count()).select_from(Place).where(Place.name == "Baner")
    )
    assert count == 1


async def test_local_places_come_first_and_short_queries_skip_the_provider(
    client: AsyncClient, session: AsyncSession, login: Login, geocoder: GeocoderSlot
) -> None:
    await add_places(session)
    fake = FakeGeocoder([BANER])
    geocoder.current = fake
    headers = await login()
    await client.get("/v1/places/search", params={"q": "Ba"}, headers=headers)
    assert fake.calls == 0
    names = [
        p["name"]
        for p in (
            await client.get("/v1/places/search", params={"q": "Pan"}, headers=headers)
        ).json()
    ]
    assert names[0] == "Panjim"


async def test_provider_failure_falls_back_to_local(
    client: AsyncClient, session: AsyncSession, login: Login, geocoder: GeocoderSlot
) -> None:
    class Down:
        async def search(self, q: str, near: object, limit: int) -> list[ProviderPlace]:
            raise TimeoutError("provider down")

    await add_places(session)
    geocoder.current = Down()
    headers = await login()
    r = await client.get("/v1/places/search", params={"q": "Panjim"}, headers=headers)
    assert r.status_code == 200
    assert [p["name"] for p in r.json()] == ["Panjim"]


def osm(ref: str, name: str, city: str = "Pune", area: bool = False) -> ProviderPlace:
    return ProviderPlace(
        ref=ref, name=name, address=f"{name}, {city}", city=city, lat=18.59, lng=73.74, area=area
    )


async def test_areas_come_before_businesses_that_mention_them(
    client: AsyncClient, login: Login, geocoder: GeocoderSlot
) -> None:
    """Searching "Hinjewadi" should offer the suburb first, not a restaurant named after it."""

    class Photon:
        async def search(self, q: str, near: object, limit: int) -> list[ProviderPlace]:
            return [osm("1", "Misal House - Hinjewadi"), osm("2", "Hinjawadi", area=True)]

    geocoder.current = Photon()
    headers = await login()
    for _ in range(2):  # the second search must not change now that both places are saved
        r = await client.get("/v1/places/search", params={"q": "hinjewadi"}, headers=headers)
        assert [p["name"] for p in r.json()] == ["Hinjawadi", "Misal House - Hinjewadi"]


async def test_saved_provider_places_do_not_crowd_out_new_results(
    client: AsyncClient, login: Login, geocoder: GeocoderSlot
) -> None:
    geocoder.current = FakeGeocoder([osm(str(i), f"Baner Shop {i}") for i in range(5)])
    headers = await login()
    await client.get("/v1/places/search", params={"q": "baner"}, headers=headers)

    geocoder.current = FakeGeocoder([BANER])
    r = await client.get("/v1/places/search", params={"q": "baner"}, headers=headers)
    assert r.json()[0]["name"] == "Baner"


async def test_saved_provider_places_still_work_when_the_provider_is_down(
    client: AsyncClient, login: Login, geocoder: GeocoderSlot
) -> None:
    class Down:
        async def search(self, q: str, near: object, limit: int) -> list[ProviderPlace]:
            raise TimeoutError("provider down")

    geocoder.current = FakeGeocoder([BANER])
    headers = await login()
    await client.get("/v1/places/search", params={"q": "baner"}, headers=headers)
    geocoder.current = Down()
    r = await client.get("/v1/places/search", params={"q": "baner"}, headers=headers)
    assert [p["name"] for p in r.json()] == ["Baner"]


async def test_search_leans_towards_home_when_no_location_is_sent(
    client: AsyncClient, session: AsyncSession, login: Login, geocoder: GeocoderSlot
) -> None:
    class Recorder:
        near: LatLng | None = None

        async def search(self, q: str, near: LatLng | None, limit: int) -> list[ProviderPlace]:
            self.near = near
            return []

    fake = geocoder.current = Recorder()
    await add_places(session)
    headers = await login()
    params = {"q": "Panjim"}
    [panjim] = (await client.get("/v1/places/search", params=params, headers=headers)).json()
    assert fake.near is None
    await client.patch("/v1/me", json={"home_place_id": panjim["id"]}, headers=headers)

    await client.get("/v1/places/search", params={"q": "baner"}, headers=headers)
    assert fake.near == LatLng(panjim["lat"], panjim["lng"])
    await client.get("/v1/places/search", params={"q": "baner", "near": "1,2"}, headers=headers)
    assert fake.near == LatLng(1, 2)


async def test_the_same_place_is_offered_once(
    client: AsyncClient, login: Login, geocoder: GeocoderSlot
) -> None:
    geocoder.current = FakeGeocoder([osm("1", "Baner Road"), osm("2", "Baner Road")])
    r = await client.get("/v1/places/search", params={"q": "baner"}, headers=await login())
    assert [p["name"] for p in r.json()] == ["Baner Road"]


async def test_photon_only_searches_the_configured_region(monkeypatch: pytest.MonkeyPatch) -> None:
    sent: dict[str, object] = {}

    async def fake_get(self: object, url: str, *, params: dict[str, object], **_: object) -> object:
        sent.update(params)
        return httpx.Response(200, json={"features": []}, request=httpx.Request("GET", url))

    monkeypatch.setattr(httpx.AsyncClient, "get", fake_get)
    await PhotonGeocoder("https://photon.test", bbox="51,6,98,36").search("baner", None, 5)
    assert sent["bbox"] == "51,6,98,36"
