"""Place search backed by a maps provider (GAP-14). The provider is faked at its boundary;
assertions are on our API and database."""

from httpx import AsyncClient
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Place
from app.services.geocoder import ProviderPlace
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
