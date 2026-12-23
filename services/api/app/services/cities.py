"""India's main cities and towns, built in (YAL-075).

Rides between cities must not depend on the free place search, which refuses busy moments and
knows cities by one spelling only. Coordinates are from OpenStreetMap (ODbL)."""

import json
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

from app.services.geo import LatLng, distance_km
from app.services.geocoder import ProviderPlace

FILE = Path(__file__).parent.parent / "data" / "cities.json"
MOST = 3
MIN_CHARS = 2


@dataclass(frozen=True)
class City:
    place: ProviderPlace
    names: tuple[str, ...]  # lowercase, the main name first, then older and other spellings


@lru_cache
def cities() -> list[City]:
    return [
        City(
            place=ProviderPlace(
                ref=f"city:{name.lower()}",
                name=name,
                address=name if name == state else f"{name}, {state}",
                city=name,
                lat=lat,
                lng=lng,
                area=True,
            ),
            names=(name.lower(), *(a.lower() for a in also)),
        )
        for name, state, also, lat, lng in json.loads(FILE.read_text())
    ]


def find_cities(q: str, near: LatLng | None = None) -> list[City]:
    """Cities whose name starts with what was typed. An exact name comes first, then the closest;
    without a position, the list's order."""
    typed = " ".join(q.split()).lower()
    if len(typed) < MIN_CHARS:
        return []
    found = [c for c in cities() if any(n.startswith(typed) for n in c.names)]
    found.sort(
        key=lambda c: (
            typed not in c.names,
            distance_km(near, LatLng(c.place.lat, c.place.lng)) if near else 0,
        )
    )
    return found[:MOST]
