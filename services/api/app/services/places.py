from collections.abc import Sequence
from functools import lru_cache
from typing import Any

import structlog
from sqlalchemy import case, func, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession
from timezonefinder import TimezoneFinder

from app.models import Place
from app.schemas.place import PlaceOut
from app.services.cities import City, find_cities
from app.services.geo import LatLng, distance_km, point
from app.services.geocoder import Geocoder, ProviderPlace

log = structlog.get_logger()
LIMIT = 5
PROVIDER_LIMIT = 10  # ask for more than we show, so an area ranked low can still move up
PROVIDER_MIN_CHARS = 3
SAME_CITY_KM = 25


@lru_cache
def _tz_finder() -> TimezoneFinder:
    return TimezoneFinder(in_memory=False)


def timezone_at(lat: float, lng: float) -> str:
    return _tz_finder().timezone_at(lat=lat, lng=lng) or "UTC"


def place_columns() -> list[Any]:
    """Place columns plus lat/lng pulled out of the geography point."""
    geom = func.ST_GeomFromWKB(func.ST_AsBinary(Place.location))
    return [
        Place.id,
        Place.name,
        Place.address,
        Place.city,
        Place.timezone,
        func.ST_Y(geom).label("lat"),
        func.ST_X(geom).label("lng"),
    ]


def to_out(rows: Sequence[Any]) -> list[PlaceOut]:
    return [PlaceOut.model_validate(r, from_attributes=True) for r in rows]


async def _save_provider_places(
    session: AsyncSession, found: list[ProviderPlace]
) -> list[PlaceOut]:
    """Insert provider places once (by provider_ref) and return our rows, in provider order."""
    if not found:
        return []
    await session.execute(
        insert(Place)
        .values(
            [
                {
                    "name": p.name,
                    "address": p.address,
                    "city": p.city,
                    "timezone": timezone_at(p.lat, p.lng),
                    "provider_ref": p.ref,
                    "location": f"SRID=4326;POINT({p.lng} {p.lat})",
                }
                for p in found
            ]
        )
        .on_conflict_do_nothing(index_elements=["provider_ref"])
    )
    await session.commit()
    refs = [p.ref for p in found]
    rows = (
        await session.execute(
            select(*place_columns(), Place.provider_ref).where(Place.provider_ref.in_(refs))
        )
    ).all()
    by_ref = {r.provider_ref: r for r in rows}
    return to_out([by_ref[ref] for ref in refs if ref in by_ref])


async def search_places(
    session: AsyncSession,
    q: str,
    near: LatLng | None = None,
    geocoder: Geocoder | None = None,
) -> list[PlaceOut]:
    """Up to 5 places: a city typed in full, our own places that start with the text (spec 8.1),
    other cities, then the rest. The rest is our own places that contain the text and provider
    suggestions, areas before shops and roads. Places saved from earlier provider searches only
    stand in when the provider is not used or is down, so they never outrank a better match."""
    typed = " ".join(q.split()).lower()
    own = await _search_local(session, q, near, own_only=True)
    cities = [c for c in find_cities(q, near) if not any(_is_city(p, c) for p in own)]
    known = await _save_provider_places(session, [c.place for c in cities])
    exact = [p for p, c in zip(known, cities, strict=True) if typed in c.names]
    rest = await _search_all(session, q, near, geocoder)
    # The provider often knows the same city under a district; keep ours.
    rest = [p for p in rest if not any(_is_city(p, c) for c in cities)]
    start = [p for p in own if p.name.lower().startswith(typed)]
    ranked = {p.id: p for p in [*exact, *start, *known, *rest]}
    return list(ranked.values())[:LIMIT]


def _is_city(place: PlaceOut, city: City) -> bool:
    centre = LatLng(city.place.lat, city.place.lng)
    close = distance_km(LatLng(place.lat, place.lng), centre) < SAME_CITY_KM
    return close and place.name.lower() in city.names


async def _search_all(
    session: AsyncSession, q: str, near: LatLng | None, geocoder: Geocoder | None
) -> list[PlaceOut]:
    if geocoder is None or len(q.strip()) < PROVIDER_MIN_CHARS:
        return await _search_local(session, q, near)
    local = await _search_local(session, q, near, own_only=True)
    if len(local) >= LIMIT:
        return local
    try:
        found = await geocoder.search(q.strip(), near, PROVIDER_LIMIT)
    except Exception:  # a provider outage must never break search
        log.warning("places.provider_failed", exc_info=True)
        return await _search_local(session, q, near)
    seen = {(p.name.lower(), p.city.lower()) for p in local}
    fresh: list[ProviderPlace] = []
    for p in found:
        if (key := (p.name.lower(), p.city.lower())) not in seen:
            seen.add(key)
            fresh.append(p)
    fresh = sorted(fresh, key=lambda p: not p.area)[: LIMIT - len(local)]
    return local + await _save_provider_places(session, fresh)


async def _search_local(
    session: AsyncSession, q: str, near: LatLng | None = None, own_only: bool = False
) -> list[PlaceOut]:
    """Spec 8.1: prefix matches first, then other substring matches, max 5.
    `own_only` leaves out places that were saved from the provider.
    With `near`, places closer to the user win ties (the app works in any city)."""
    q = q.strip()
    if not q:
        return []
    name = func.lower(Place.name)
    needle = q.lower()
    rank = case((name.startswith(needle), 0), else_=1)
    stmt = (
        select(*place_columns())
        .where(name.contains(needle))
        .order_by(
            rank,
            func.ST_Distance(Place.location, point(near)) if near else Place.name,
            Place.name,
        )
        .limit(LIMIT)
    )
    if own_only:
        stmt = stmt.where(Place.provider_ref.is_(None))
    return to_out((await session.execute(stmt)).all())
