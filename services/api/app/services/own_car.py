"""Seats in someone's own car (YAL-076). The host sets the price, with no limit from us (YAL-078).

Nobody drives more than 14 shared rides in 7 days, as in the Maharashtra Motor Vehicle Aggregator
Rules, 2026 (rule 31). That number is in settings."""

from datetime import timedelta

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.errors import ConflictError, DomainError
from app.models import Trip, User
from app.models.enums import RideType, TripStatus

WEEK = timedelta(days=7)


class PriceRequiredError(DomainError):
    status, code, title = 422, "price_required", "Set a price"


class PriceRaisedError(ConflictError):
    code, title = "price_raised", "People already booked at this price"


class ConfirmCarError(DomainError):
    status, code, title = 422, "confirm_car", "Confirm your car and licence"


class TooManyDrivesError(ConflictError):
    code, title = "too_many_drives", "Weekly limit reached"


class OwnCarOffError(DomainError):
    status, code, title = 422, "own_car_off", "Own car rides are not available yet"


def check_price(trip: Trip) -> None:
    if trip.ride_type == RideType.own_car and trip.cost_per_person is None:
        raise PriceRequiredError("Set a price per seat. It can be 0 for a free ride.")


async def check_driver(session: AsyncSession, host: User, trip: Trip) -> None:
    """The person confirmed their car and licence, and is not driving as a business."""
    if trip.ride_type != RideType.own_car:
        return
    s = get_settings()
    if not s.own_car_enabled:
        raise OwnCarOffError("Posting rides in your own car is switched off for now.")
    if host.car_confirmed_at is None:
        raise ConfirmCarError(
            "Confirm that you have a driving licence, a private car and insurance that covers "
            "passengers. You do this once, when you post a ride in the Yalla app."
        )
    drives = await session.scalars(
        select(Trip.departs_at).where(
            Trip.host_id == host.id,
            Trip.id != trip.id,
            Trip.ride_type == RideType.own_car,
            Trip.status != TripStatus.cancelled,
            Trip.departs_at.between(trip.departs_at - WEEK, trip.departs_at + WEEK),
        )
    )
    times = sorted([*drives.all(), trip.departs_at])
    most = s.own_car_weekly_rides
    if any(times[i + most] - times[i] < WEEK for i in range(len(times) - most)):
        raise TooManyDrivesError(f"You can offer up to {most} rides in your car in any 7 days.")
