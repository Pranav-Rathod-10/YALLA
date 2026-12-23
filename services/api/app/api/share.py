"""Public pages behind shared links: /t/{trip} and /e/{event} (YAL-073).

Social apps read a link's title and picture without running JavaScript, so the API writes these
two pages itself. Anyone with a link can open them, so a trip shows only what someone needs to
decide: the route, time, seats and cost. Never people, the pickup note or the chat."""

import uuid
from datetime import UTC, datetime, timedelta
from html import escape
from zoneinfo import ZoneInfo

from fastapi import APIRouter
from fastapi.responses import HTMLResponse

from app.api.deps import SessionDep
from app.core.config import get_settings
from app.models import Event, Trip
from app.models.enums import Joining, RideType, TripStatus
from app.services.events import AFTER
from app.services.ride import ride_minutes
from app.services.trips import load_checkpoints, load_place

router = APIRouter(tags=["share"], include_in_schema=False)

HEADERS = {
    # The page holds other people's text, so no script can run on it.
    "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; img-src https: http:;"
    " base-uri 'none'; form-action 'none'",
    "Cache-Control": "public, max-age=60",
}

STYLE = """body{margin:0;background:#f1f1f1;color:#111;font:16px/1.45 system-ui,sans-serif}
main{max-width:420px;margin:0 auto;padding:32px 18px}
.logo{color:#1f6b3f;font-weight:700;font-size:20px}
.card{background:#fff;border-radius:18px;padding:20px;margin-top:16px;overflow:hidden}
img{display:block;width:calc(100% + 40px);margin:-20px -20px 16px;max-height:220px;object-fit:cover}
h1{font-size:24px;line-height:1.2;margin:0 0 8px}p{margin:4px 0;color:#444}
.go{display:block;margin-top:16px;padding:15px;border-radius:14px;background:#1f6b3f;color:#fff;
text-align:center;font-weight:600;text-decoration:none}"""


def _page(
    title: str,
    lines: list[str],
    button: str,
    path: str,
    *,
    image: str | None = None,
    index: bool = False,
    status: int = 200,
) -> HTMLResponse:
    web = get_settings().web_url.rstrip("/")
    name, about = escape(title), escape(" · ".join(lines))
    picture = escape(image if image and image.startswith("https://") else f"{web}/icon-512.png")
    banner = f'<img src="{picture}" alt="">' if image and image.startswith("https://") else ""
    robots = "" if index else '<meta name="robots" content="noindex">'
    body = "".join(f"<p>{escape(line)}</p>" for line in lines)
    html = f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{name} | Yalla</title>
<meta name="description" content="{about}">
<meta property="og:site_name" content="Yalla">
<meta property="og:type" content="website">
<meta property="og:title" content="{name}">
<meta property="og:description" content="{about}">
<meta property="og:image" content="{picture}">
<meta name="twitter:card" content="{"summary_large_image" if banner else "summary"}">
{robots}<style>{STYLE}</style></head>
<body><main><div class="logo">Yalla</div>
<div class="card">{banner}<h1>{name}</h1>{body}
<a class="go" href="{escape(web + path)}">{escape(button)}</a></div></main></body></html>"""
    return HTMLResponse(html, status_code=status, headers=HEADERS)


def _when(at: datetime, zone: str) -> str:
    local = at.astimezone(ZoneInfo(zone))
    return f"{local:%a} {local.day} {local:%b}, {local.hour % 12 or 12}:{local:%M %p}"


def _has_left(trip: Trip) -> bool:
    window_ends = trip.departs_at + timedelta(minutes=trip.window_minutes)
    return trip.started_at is not None or window_ends < datetime.now(UTC)


@router.get("/t/{trip_id}")
async def shared_trip(trip_id: uuid.UUID, session: SessionDep) -> HTMLResponse:
    trip = await session.get(Trip, trip_id)
    if trip is None or trip.status == TripStatus.cancelled or _has_left(trip):
        return _page(
            "This ride is no longer available",
            ["It was cancelled or has already left."],
            "Find another ride",
            "/trips",
            status=404,
        )
    start = await load_place(session, trip.from_place_id)
    end = await load_place(session, trip.to_place_id)
    via = await load_checkpoints(session, trip.id)
    left = trip.passenger_seats - trip.seats_taken
    open_ = left > 0 and not trip.closed and trip.status == TripStatus.open
    own_car = trip.ride_type == RideType.own_car
    lines = [_when(trip.departs_at, trip.timezone)]
    if via:
        lines.append("Via " + ", ".join(p.name for p in via))
    if (minutes := ride_minutes(trip.drive_minutes)) is not None:
        lines.append(f"About {minutes} min")
    if own_car:
        lines.append("In the host's own car")
    lines.append(f"{left} seat{'' if left == 1 else 's'} left" if open_ else "Full right now")
    if trip.cost_per_person is not None:
        lines.append(f"₹{trip.cost_per_person} per person")
    elif trip.cost_shared:
        lines.append("Cost shared")
    if trip.females_only:
        lines.append("Females only")
    button = "Book this ride" if trip.joining == Joining.instant else "Ask to join"
    return _page(
        f"{'Ride' if own_car else 'Cab'} from {start.name} to {end.name}",
        lines,
        button if open_ else "Open in Yalla",
        f"/trips/{trip.id}",
    )


@router.get("/e/{event_id}")
async def shared_event(event_id: uuid.UUID, session: SessionDep) -> HTMLResponse:
    event = await session.get(Event, event_id)
    if event is None or event.starts_at < datetime.now(UTC) - AFTER:
        return _page(
            "This event is no longer available", [], "See other events", "/social", status=404
        )
    venue = await load_place(session, event.venue_place_id)
    return _page(
        event.name,
        [_when(event.starts_at, venue.timezone), venue.address, "Share a cab there and back."],
        "Find a ride",
        f"/social?event={event.id}",
        image=event.image_url,
        index=True,
    )
