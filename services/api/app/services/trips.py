import uuid
from datetime import UTC, datetime, timedelta
from typing import Any
from zoneinfo import ZoneInfo

from sqlalchemy import Select, case, delete, func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import aliased

from app.core.errors import DomainError, NotFoundError
from app.models import Place, SavedTrip, Trip, TripMember, TripRequest, User
from app.models.enums import MemberRole, TripStatus
from app.schemas.common import UserSummary
from app.schemas.place import PlaceOut
from app.schemas.trip import MyRequest, TripCreate, TripDetail, TripOut
from app.schemas.trip_filters import TripFilters
from app.services.eligibility import can_request
from app.services.geo import LatLng, place_point, point, within
from app.services.places import place_columns

CURRENT_LOCATION = "current location"
MINUTES_PER_DAY = 24 * 60
TIME_WINDOW_MIN = 60


class PastDateError(DomainError):
    code, title = "past_date", "Date is in the past"


async def load_place(session: AsyncSession, place_id: uuid.UUID) -> PlaceOut:
    row = (
        await session.execute(select(*place_columns()).where(Place.id == place_id))
    ).one_or_none()
    if row is None:
        raise NotFoundError("Place not found.")
    return PlaceOut.model_validate(row, from_attributes=True)


LIST_AVATARS = 4


async def _travellers(
    session: AsyncSession, trip_id: uuid.UUID, limit: int | None = None
) -> list[UserSummary]:
    stmt = (
        select(User.id, User.name)
        .join(TripMember, TripMember.user_id == User.id)
        .where(TripMember.trip_id == trip_id)
        .order_by(case((TripMember.role == MemberRole.host, 0), else_=1), TripMember.joined_at)
        .limit(limit)
    )
    return [
        UserSummary.model_validate(r, from_attributes=True) for r in await session.execute(stmt)
    ]


async def _my_request(session: AsyncSession, trip_id: uuid.UUID, viewer: User) -> MyRequest | None:
    req = await session.scalar(
        select(TripRequest)
        .where(TripRequest.trip_id == trip_id, TripRequest.requester_id == viewer.id)
        .order_by(TripRequest.created_at.desc())
        .limit(1)
    )
    return None if req is None else MyRequest(id=req.id, status=req.status)


async def _to_out(
    session: AsyncSession, trip: Trip, viewer: User, avatars: int | None = LIST_AVATARS
) -> TripOut:
    host = await session.get(User, trip.host_id)
    if host is None:
        raise NotFoundError("Trip host not found.")
    tz = ZoneInfo(trip.timezone)
    departs_at = trip.departs_at.astimezone(tz)
    member = await session.get(TripMember, (trip.id, viewer.id))
    return TripOut(
        **{k: getattr(trip, k) for k in TripOut.model_fields if hasattr(Trip, k)}
        | {"departs_at": departs_at},
        window_ends_at=departs_at + timedelta(minutes=trip.window_minutes),
        from_place=await load_place(session, trip.from_place_id),
        to_place=await load_place(session, trip.to_place_id),
        seats_left=trip.passenger_seats - trip.seats_taken,
        host=UserSummary.model_validate(host),
        can_request=can_request(viewer, trip),
        travellers=await _travellers(session, trip.id, avatars),
        saved=await session.get(SavedTrip, (viewer.id, trip.id)) is not None,
        is_host=trip.host_id == viewer.id,
        is_traveller=member is not None and member.role == MemberRole.traveller,
        my_request=await _my_request(session, trip.id, viewer),
    )


async def create_trip(session: AsyncSession, host: User, data: TripCreate) -> TripOut:
    to_place = await load_place(session, data.to_place_id)
    from_place = await load_place(session, data.from_place_id)
    # The host enters local date and time at the pickup; store the instant (ADR 0006).
    departs_at = datetime.combine(
        data.depart_date, data.window_start, ZoneInfo(from_place.timezone)
    )
    if departs_at < datetime.now(UTC):
        raise PastDateError("Past dates cannot be posted.")
    trip = Trip(
        host_id=host.id,
        title=data.title or f"Trip to {to_place.name}",
        tag="Cab trip",
        from_place_id=data.from_place_id,
        to_place_id=data.to_place_id,
        pickup=data.pickup or from_place.name,
        departs_at=departs_at,
        timezone=from_place.timezone,
        window_minutes=data.window_minutes,
        passenger_seats=data.passenger_seats,
        seats_taken=0,
        vehicle=data.vehicle,
        cost_per_person=data.cost_per_person,
        cost_shared=data.cost_shared,
        joining=data.joining,
        females_only=data.females_only,
    )
    session.add(trip)
    await session.flush()
    session.add(TripMember(trip_id=trip.id, user_id=host.id, role=MemberRole.host))
    await session.commit()
    return await _to_out(session, trip, host)


def _start_min() -> Any:
    """Minutes since local midnight of the window start (spec: startMin)."""
    local = func.timezone(Trip.timezone, Trip.departs_at)
    return func.extract("hour", local) * 60 + func.extract("minute", local)


def _place_filter(
    stmt: Select[Trip],
    column: Any,
    *,
    place_id: uuid.UUID | None,
    near: LatLng | None,
    text: str | None,
    radius_km: float,
) -> Select[Trip]:
    """Match by distance (ADR 0003). Free text is only a fallback for clients without a place."""
    place = aliased(Place)
    if place_id is not None:
        origin = place_point(place_id)
    elif near is not None:
        origin = point(near)
    elif text and text.strip().lower() != CURRENT_LOCATION:
        return stmt.join(place, place.id == column).where(place.name.icontains(text.strip()))
    else:
        return stmt
    return stmt.join(place, place.id == column).where(within(place.location, origin, radius_km))


def filtered(stmt: Select[Trip], f: TripFilters) -> Select[Trip]:
    # Only trips people can still join: not cancelled or completed, not already left (YAL-B05).
    stmt = stmt.where(
        Trip.status.in_((TripStatus.open, TripStatus.full)), Trip.departs_at > func.now()
    )
    if f.departs_after is not None:
        stmt = stmt.where(Trip.departs_at >= f.departs_after)
    if f.departs_before is not None:
        stmt = stmt.where(Trip.departs_at <= f.departs_before)
    if f.on_date is not None:
        stmt = stmt.where(func.date(func.timezone(Trip.timezone, Trip.departs_at)) == f.on_date)
    stmt = _place_filter(
        stmt,
        Trip.from_place_id,
        place_id=f.from_place_id,
        near=f.from_near,
        text=f.from_text,
        radius_km=f.from_radius_km or f.radius_km,
    )
    stmt = _place_filter(
        stmt,
        Trip.to_place_id,
        place_id=f.to_place_id,
        near=f.to_near,
        text=f.to_text,
        radius_km=f.to_radius_km or f.radius_km,
    )
    if f.time_min is not None:
        # Distance on a 24 h clock: 23:30 and 00:00 are 30 minutes apart, not 1410 (YAL-B01).
        diff = func.abs(_start_min() - f.time_min)
        stmt = stmt.where(func.least(diff, MINUTES_PER_DAY - diff) <= TIME_WINDOW_MIN)
    return stmt


async def list_trips(session: AsyncSession, f: TripFilters, viewer: User) -> list[TripOut]:
    stmt = filtered(select(Trip), f).order_by(Trip.departs_at, Trip.id)
    trips = (await session.scalars(stmt)).all()
    return [await _to_out(session, t, viewer) for t in trips]


async def get_trip(session: AsyncSession, trip_id: uuid.UUID, viewer: User) -> TripDetail:
    trip = await session.get(Trip, trip_id)
    if trip is None:
        raise NotFoundError("Trip not found.")
    out = await _to_out(session, trip, viewer, avatars=None)
    return TripDetail(**out.model_dump())


async def set_saved(session: AsyncSession, user: User, trip_id: uuid.UUID, saved: bool) -> None:
    if await session.get(Trip, trip_id) is None:
        raise NotFoundError("Trip not found.")
    exists = await session.get(SavedTrip, (user.id, trip_id))
    if saved and exists is None:
        session.add(SavedTrip(user_id=user.id, trip_id=trip_id))
    elif not saved and exists is not None:
        await session.execute(
            delete(SavedTrip).where(SavedTrip.user_id == user.id, SavedTrip.trip_id == trip_id)
        )
    await session.commit()
