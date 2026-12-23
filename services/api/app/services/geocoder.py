"""Place autocomplete from a maps provider (GAP-14).

Default provider: Photon (komoot), built on OpenStreetMap: free, no key, search-as-you-type.
Results are cached in Redis and saved into `places` the first time they are returned, so trips
only ever reference our own place ids. OSM data is ODbL: credit "© OpenStreetMap contributors".
Swap in Mappls or Google later by adding another class with the same `search` method."""

import asyncio
import hashlib
import json
from dataclasses import asdict, dataclass
from typing import Any, Protocol

import httpx
import structlog
from redis.asyncio import Redis

from app.services.geo import LatLng

log = structlog.get_logger()
CACHE_SECONDS = 24 * 60 * 60


@dataclass(frozen=True)
class ProviderPlace:
    ref: str  # stable provider id, e.g. "osm:N:6616602606"
    name: str
    address: str
    city: str
    lat: float
    lng: float
    area: bool = False  # a suburb, town or city rather than a shop, road or building


class Geocoder(Protocol):
    async def search(self, q: str, near: LatLng | None, limit: int) -> list[ProviderPlace]: ...


def _photon_place(feature: dict[str, Any]) -> ProviderPlace | None:
    p, coords = feature.get("properties", {}), feature.get("geometry", {}).get("coordinates")
    if not p.get("name") or not coords or not p.get("osm_id"):
        return None
    city = p.get("city") or p.get("county") or p.get("state") or ""
    parts = [p.get("name"), p.get("street"), p.get("district"), city, p.get("state")]
    seen: list[str] = []
    for part in parts:
        if part and part not in seen:
            seen.append(part)
    return ProviderPlace(
        ref=f"osm:{p.get('osm_type', '?')}:{p['osm_id']}",
        name=str(p["name"])[:120],
        address=", ".join(seen)[:255],
        city=str(city)[:80],
        lat=float(coords[1]),
        lng=float(coords[0]),
        area=p.get("osm_key") == "place",
    )


RETRY_AFTER = 0.4  # seconds


class PhotonGeocoder:
    def __init__(
        self, base_url: str, redis: Redis | None = None, timeout: float = 3.0, bbox: str = ""
    ) -> None:
        self.base_url, self.redis, self.timeout = base_url.rstrip("/"), redis, timeout
        self.bbox = bbox

    async def _get(self, params: dict[str, Any]) -> httpx.Response:
        """One more try after a short pause: the free server refuses requests in busy moments."""
        url, headers = f"{self.base_url}/api/", {"User-Agent": "yalla-api"}
        async with httpx.AsyncClient(timeout=self.timeout) as client:
            try:
                r = await client.get(url, params=params, headers=headers)
                r.raise_for_status()
            except (httpx.ConnectError, httpx.ConnectTimeout, httpx.HTTPStatusError) as exc:
                if isinstance(exc, httpx.HTTPStatusError) and exc.response.status_code < 500:
                    raise
                await asyncio.sleep(RETRY_AFTER)
                r = await client.get(url, params=params, headers=headers)
                r.raise_for_status()
            return r

    async def search(self, q: str, near: LatLng | None, limit: int) -> list[ProviderPlace]:
        params: dict[str, Any] = {"q": q, "limit": limit}
        if self.bbox:
            params["bbox"] = self.bbox
        if near is not None:
            params |= {"lat": round(near.lat, 2), "lon": round(near.lng, 2)}
        key = (
            "geo:photon:v2:"
            + hashlib.sha256(json.dumps(params, sort_keys=True).encode()).hexdigest()
        )
        if self.redis is not None and (hit := await self.redis.get(key)):
            return [ProviderPlace(**d) for d in json.loads(hit)]
        r = await self._get(params)
        places = [p for f in r.json().get("features", []) if (p := _photon_place(f))]
        if self.redis is not None:
            await self.redis.set(key, json.dumps([asdict(p) for p in places]), ex=CACHE_SECONDS)
        return places
