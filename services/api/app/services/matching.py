"""Rank rides by how little they put the rider out (proposal 0004, section 5).

score = walk to the pickup + walk from the drop-off + minutes away from the wanted time.
Everything is in minutes and the lowest score wins. Distances are straight lines."""

import math
from dataclasses import dataclass
from datetime import datetime

from app.core.config import get_settings
from app.schemas.place import PlaceOut
from app.schemas.trip import TripOut
from app.services.geo import LatLng


@dataclass(frozen=True)
class Match:
    trip: TripOut
    get_in: PlaceOut
    get_out: PlaceOut
    walk_in_km: float
    walk_out_km: float
    minutes_off: int
    score: float


def distance_km(a: LatLng, b: LatLng) -> float:
    dlat, dlng = math.radians(b.lat - a.lat), math.radians(b.lng - a.lng)
    h = (
        math.sin(dlat / 2) ** 2
        + math.cos(math.radians(a.lat)) * math.cos(math.radians(b.lat)) * math.sin(dlng / 2) ** 2
    )
    return 12742 * math.asin(math.sqrt(h))


def match(
    trip: TripOut,
    start: LatLng,
    end: LatLng,
    leave_around: datetime | None,
    arrive_by: datetime | None = None,
) -> Match | None:
    """The best place to get in and a later one to get out. None when it arrives too late."""
    per_km = get_settings().walk_minutes_per_km
    if arrive_by is not None:
        if trip.arrives_at is None or trip.arrives_at > arrive_by:
            return None
        off = (arrive_by - trip.arrives_at).total_seconds() / 60
    elif leave_around is not None:
        off = abs((trip.departs_at - leave_around).total_seconds()) / 60
    else:
        off = 0
    stops = [trip.from_place, *trip.checkpoints, trip.to_place]
    walk_in, walk_out, i, j = min(
        (
            (
                distance_km(start, LatLng(a.lat, a.lng)),
                distance_km(end, LatLng(b.lat, b.lng)),
                i,
                j,
            )
            for i, a in enumerate(stops)
            for j, b in enumerate(stops)
            if i < j
        ),
        key=lambda option: option[0] + option[1],
    )
    return Match(
        trip=trip,
        get_in=stops[i],
        get_out=stops[j],
        walk_in_km=round(walk_in, 1),
        walk_out_km=round(walk_out, 1),
        minutes_off=round(off),
        score=round((walk_in + walk_out) * per_km + off, 1),
    )
