"""Seats in someone's own car (YAL-076).

A private car may share the cost of a drive but never earn from it. The limits are those of the
Maharashtra Motor Vehicle Aggregator Rules, 2026 (rules 31 to 34), the clearest ones in India, and
we use them everywhere: one rider pays at most 25% of the cost of the ride, all riders together at
most 50%, and nobody drives more than 14 shared rides in 7 days. All of it is in settings."""

from dataclasses import dataclass
from datetime import timedelta

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.errors import ConflictError, DomainError
from app.models import Trip, User
from app.models.enums import RideType, TripStatus
from app.schemas.place import PlaceOut
from app.services.geo import LatLng, distance_km

ROUND_TO = 5
# Roads are longer than a straight line; only used when no route was found.
ROAD_FACTOR = 1.3
WEEK = timedelta(days=7)


class PriceRequiredError(DomainError):
    status, code, title = 422, "price_required", "Set a price"


class PriceTooHighError(DomainError):
    status, code, title = 422, "price_too_high", "Price too high"


class PriceRaisedError(ConflictError):
    code, title = "price_raised", "People already booked at this price"


class ConfirmCarError(DomainError):
    status, code, title = 422, "confirm_car", "Confirm your car and licence"


class TooManyDrivesError(ConflictError):
    code, title = "too_many_drives", "Weekly limit reached"


class OwnCarOffError(DomainError):
    status, code, title = 422, "own_car_off", "Own car rides are not available yet"


@dataclass(frozen=True)
class Price:
    suggested: int
    most: int


def fair_price(distance_m: int, seats: int) -> Price:
    """Per seat, in rupees, rounded down so the total never goes over the limit."""
    s = get_settings()
    cost = distance_m / 1000 * s.car_cost_per_km
    share = min(s.rider_share_percent, s.all_riders_share_percent / seats) / 100
    most = int(cost * share) // ROUND_TO * ROUND_TO
    suggested = int(most * s.suggested_price_percent / 100) // ROUND_TO * ROUND_TO
    return Price(suggested=suggested, most=most)


def trip_distance_m(trip: Trip, start: PlaceOut, end: PlaceOut) -> int:
    if trip.distance_m is not None:
        return trip.distance_m
    straight = distance_km(LatLng(start.lat, start.lng), LatLng(end.lat, end.lng))
    return round(straight * ROAD_FACTOR * 1000)


def check_price(trip: Trip, start: PlaceOut, end: PlaceOut) -> None:
    if trip.ride_type != RideType.own_car:
        return
    if trip.cost_per_person is None:
        raise PriceRequiredError("Set a price per seat. It can be 0 for a free ride.")
    most = fair_price(trip_distance_m(trip, start, end), trip.passenger_seats).most
    if trip.cost_per_person > most:
        raise PriceTooHighError(
            f"The most you can ask on this ride is ₹{most} per seat, because sharing your car can "
            "cover part of its cost but not make a profit."
        )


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
