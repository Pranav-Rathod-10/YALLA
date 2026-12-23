"""Driving time and route line between places (YAL-070).

Default provider: OSRM's public server on OpenStreetMap data: free, no key, best effort, and it
does not know about live traffic, so we add `ride_buffer_minutes`. Its policy asks us to credit
OSRM and "© OpenStreetMap contributors". Add another class with the same `route` method to use
Google or Mappls instead."""

import hashlib
import json
import math
from collections.abc import Sequence
from dataclasses import asdict, dataclass
from typing import Protocol

import httpx
import structlog
from redis.asyncio import Redis

from app.core.config import get_settings
from app.services.geo import LatLng

log = structlog.get_logger()
CACHE_SECONDS = 24 * 60 * 60


@dataclass(frozen=True)
class Route:
    drive_minutes: int
    distance_m: int
    polyline: str  # Google encoded polyline, precision 5


class RouteProvider(Protocol):
    async def route(self, points: Sequence[LatLng]) -> Route | None: ...


class OsrmRouter:
    def __init__(self, base_url: str, redis: Redis | None = None, timeout: float = 4.0) -> None:
        self.base_url, self.redis, self.timeout = base_url.rstrip("/"), redis, timeout

    async def route(self, points: Sequence[LatLng]) -> Route | None:
        path = ";".join(f"{p.lng:.4f},{p.lat:.4f}" for p in points)
        key = "route:osrm:v2:" + hashlib.sha256(path.encode()).hexdigest()
        if self.redis is not None and (hit := await self.redis.get(key)):
            return Route(**json.loads(hit))
        async with httpx.AsyncClient(timeout=self.timeout) as client:
            r = await client.get(
                f"{self.base_url}/route/v1/driving/{path}",
                params={"overview": "simplified", "geometries": "polyline"},
                headers={"User-Agent": "yalla-api"},
            )
        if r.status_code == 400:  # NoRoute / NoSegment: no road connects these points
            return None
        r.raise_for_status()
        reply = r.json()
        # The server moves each point to the nearest road, even across the sea.
        gap = max((w.get("distance", 0) for w in reply.get("waypoints", [])), default=0)
        if gap > get_settings().max_road_gap_km * 1000:
            return None
        best = reply["routes"][0]
        found = Route(
            drive_minutes=max(1, math.ceil(best["duration"] / 60)),
            distance_m=round(best["distance"]),
            polyline=best["geometry"],
        )
        if self.redis is not None:
            await self.redis.set(key, json.dumps(asdict(found)), ex=CACHE_SECONDS)
        return found


async def find_route(router: RouteProvider | None, points: Sequence[LatLng]) -> Route | None:
    """None when routing is off, down or impossible: a trip can always be posted without it."""
    if router is None:
        return None
    try:
        return await router.route(points)
    except Exception:
        log.warning("routes.provider_failed", exc_info=True)
        return None
