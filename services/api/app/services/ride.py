"""How long a ride takes, when it arrives, and whether two rides overlap (YAL-070)."""

import uuid
from datetime import UTC, datetime, timedelta

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.errors import ConflictError
from app.models import Trip, TripMember, User
from app.models.enums import TripStatus

ROUND_TO = 5
# No road trip in the map area takes longer; only used to narrow the search for clashes.
LONGEST_RIDE = timedelta(days=5)


class TimeClashError(ConflictError):
    code, title = "time_clash", "Another trip at the same time"


def ride_minutes(drive_minutes: int | None) -> int | None:
    """Driving time plus the safety margins, rounded up to 5 minutes."""
    if drive_minutes is None:
        return None
    s = get_settings()
    long_part = max(0, drive_minutes - s.long_ride_after_minutes)
    total = drive_minutes + s.ride_buffer_minutes + long_part * s.long_ride_extra_percent // 100
    return -(-total // ROUND_TO) * ROUND_TO


def arrives_at(trip: Trip, now: datetime | None = None) -> datetime | None:
    """Counted from the real start once the host starts the ride. Before that it is counted from
    the booked time, or from now when the trip is running late."""
    minutes = ride_minutes(trip.drive_minutes)
    if minutes is None:
        return None
    start = trip.started_at or max(trip.departs_at, now or datetime.now(UTC))
    return start + timedelta(minutes=minutes)


def _span(trip: Trip) -> tuple[datetime, datetime]:
    start = trip.started_at or trip.departs_at
    minutes = ride_minutes(trip.drive_minutes) or get_settings().unknown_ride_minutes
    return start, start + timedelta(minutes=minutes)


async def check_time_clash(
    session: AsyncSession, user_id: uuid.UUID, trip: Trip, *, other_person: bool = False
) -> None:
    """Refuse a second trip that overlaps one the user already hosts or has a seat on.
    Locks the user row, so two bookings sent at the same moment cannot both pass."""
    if not get_settings().block_overlapping_trips:
        return
    await session.execute(select(User.id).where(User.id == user_id).with_for_update(key_share=True))
    start, end = _span(trip)
    mine = await session.scalars(
        select(Trip)
        .join(TripMember, TripMember.trip_id == Trip.id)
        .where(
            TripMember.user_id == user_id,
            Trip.id != trip.id,
            Trip.status.in_((TripStatus.open, TripStatus.full)),
            Trip.departs_at.between(start - LONGEST_RIDE, end),
        )
    )
    for other in mine:
        other_start, other_end = _span(other)
        if start < other_end and other_start < end:
            raise TimeClashError(
                "They already have another trip at that time."
                if other_person
                else f"You already have a trip at that time: {other.title}."
            )
