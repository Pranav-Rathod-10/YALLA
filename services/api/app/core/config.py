from functools import lru_cache
from typing import Literal

from pydantic import SecretStr, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="YALLA_", env_file=".env", extra="ignore")

    env: Literal["dev", "test", "prod"] = "dev"
    app_name: str = "Yalla API"
    log_level: str = "INFO"
    log_json: bool = False
    cors_origins: list[str] = ["http://localhost:5173", "http://localhost:8081"]

    # Public address of the web app; shared links lead there.
    web_url: str = "http://localhost:5173"

    database_url: str = "postgresql+asyncpg://yalla:yalla@localhost:5432/yalla"
    redis_url: str = "redis://localhost:6379/0"

    @field_validator("database_url")
    @classmethod
    def _async_driver(cls, url: str) -> str:
        """Hosts hand out `postgresql://…`; SQLAlchemy needs the async driver in the name."""
        scheme, sep, rest = url.strip().partition("://")
        return f"postgresql+asyncpg{sep}{rest}" if scheme in ("postgres", "postgresql") else url

    jwt_secret: SecretStr = SecretStr("dev-only-change-me-not-for-production")
    access_token_minutes: int = 15
    refresh_token_days: int = 30

    # Clerk (GAP-01): issuer from the Clerk dashboard, e.g. https://xxx.clerk.accounts.dev.
    # Empty = Clerk tokens are refused and only the OTP login works.
    clerk_issuer: str = ""
    # Allowed `azp` (web origins). Defaults to cors_origins when empty.
    clerk_authorized_parties: list[str] = []

    # Place autocomplete (GAP-14): "photon" (OpenStreetMap, free) or "none" (our table only).
    places_provider: Literal["none", "photon"] = "photon"
    photon_url: str = "https://photon.komoot.io"
    # Only offer places inside this box (min lng, min lat, max lng, max lat): India and the Gulf.
    # Without it "Baner" finds streets in Stockholm. Empty searches the whole world.
    photon_bbox: str = "51,6,98,36"

    # Driving time and route line (YAL-070): "osrm" (OpenStreetMap, free) or "none".
    routes_provider: Literal["none", "osrm"] = "osrm"
    osrm_url: str = "https://router.project-osrm.org"
    # Added to the driving time for traffic and gathering, because free routing has no traffic.
    ride_buffer_minutes: int = 15
    # Free routing assumes empty highways, so long rides get more: this share of the driving time
    # after the first `long_ride_after_minutes` (Pune to Mumbai: 2 h 3 min becomes 2 h 45 min).
    long_ride_after_minutes: int = 60
    long_ride_extra_percent: int = 40
    # A route is refused when its road starts this far from the place, e.g. on an island.
    max_road_gap_km: float = 5.0

    # AI agents over MCP. `mcp_url` is the public address of /mcp, e.g. https://api.yalla.app/mcp.
    # Real agents need it and `clerk_issuer`; without them only local test passes work.
    mcp_enabled: bool = True
    mcp_url: str = ""
    # Label chat messages and queries written by an agent. Off hides it everywhere.
    show_sent_with_ai: bool = True

    # Limits (owner, 2026-12-23): every number here can be changed without a code change.
    search_radius_default_km: float = 5.0
    # Between cities people travel further to the pickup, so an open radius gets wider.
    intercity_from_km: float = 60.0
    intercity_radius_km: float = 20.0
    search_radius_max_km: float = 50.0
    search_time_window_minutes: int = 60
    board_open_hours: int = 48
    otp_ttl_seconds: int = 300
    max_checkpoints: int = 5
    max_saved_places: int = 20
    cab_max_seats: int = 3
    # Own car rides (YAL-076). The host sets the price; the weekly limit is Maharashtra's rule.
    own_car_enabled: bool = True
    own_car_max_seats: int = 6
    own_car_weekly_rides: int = 14
    # AI agents, per person in any 24 hours.
    agent_daily_bookings: int = 5
    agent_daily_messages: int = 30
    # Ride ranking for agents: walking pace, how far to look and how many hours either side.
    walk_minutes_per_km: float = 12
    agent_search_hours: int = 3
    # Two trips at the same time are refused. Without a route we assume a ride this long.
    block_overlapping_trips: bool = True
    unknown_ride_minutes: int = 60
    # How long before the booked time a host may tap Start ride.
    start_early_minutes: int = 60

    # ADR 0007: require gender_verified for Females only trips (off until verification exists).
    females_only_require_verified: bool = False


@lru_cache
def get_settings() -> Settings:
    settings = Settings()
    if (
        settings.env == "prod"
        and settings.jwt_secret.get_secret_value() == "dev-only-change-me-not-for-production"
    ):
        raise RuntimeError("YALLA_JWT_SECRET must be set in production.")
    return settings
