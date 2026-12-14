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
from app.services.geo import LatLng, point
from app.services.geocoder import Geocoder, ProviderPlace

log = structlog.get_logger()
LIMIT = 5
PROVIDER_MIN_CHARS = 3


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
    """Our places first (spec 8.1 ranking), then provider suggestions to fill up to 5."""
    local = await _search_local(session, q, near)
    if geocoder is None or len(local) >= LIMIT or len(q.strip()) < PROVIDER_MIN_CHARS:
        return local
    try:
        found = await geocoder.search(q.strip(), near, LIMIT)
    except Exception:  # a provider outage must never break search
        log.warning("places.provider_failed", exc_info=True)
        return local
    seen = {(p.name.lower(), p.city.lower()) for p in local}
    fresh = [p for p in found if (p.name.lower(), p.city.lower()) not in seen]
    return (local + await _save_provider_places(session, fresh))[:LIMIT]


async def _search_local(
    session: AsyncSession, q: str, near: LatLng | None = None
) -> list[PlaceOut]:
    """Spec 8.1: prefix matches first, then other substring matches, max 5.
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
    return to_out((await session.execute(stmt)).all())
