import uuid
from datetime import UTC, datetime, timedelta
from typing import Any
from zoneinfo import ZoneInfo

from sqlalchemy import Select, case, delete, func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import aliased

from app.core.config import get_settings
from app.core.errors import DomainError, ForbiddenError, NotFoundError
from app.models import Place, SavedTrip, Trip, TripMember, TripRequest, User
from app.models.enums import AlertKind, MemberRole, RequestStatus, TripStatus
from app.schemas.common import UserSummary
from app.schemas.place import PlaceOut
from app.schemas.trip import MyRequest, TripCreate, TripDetail, TripOut, TripUpdate
from app.schemas.trip_filters import TripFilters
from app.services.board import board_open
from app.services.eligibility import can_request
from app.services.geo import LatLng, place_point, point, within
from app.services.notifications import notify
from app.services.places import place_columns

CURRENT_LOCATION = "current location"
MINUTES_PER_DAY = 24 * 60


class PastDateError(DomainError):
    code, title = "past_date", "Date is in the past"


class EditPastDateError(PastDateError):
    status = 422


class SeatsBelowTakenError(DomainError):
    status, code, title = 422, "seats_below_taken", "Fewer seats than people going"


class NotATravellerError(DomainError):
    status, code, title = 422, "not_a_traveller", "Co-host must be on the trip"


class TripNotEditableError(DomainError):
    status, code, title = 409, "trip_closed", "Trip can no longer be changed"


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
        full=trip.closed,
        muted=member is not None and member.muted,
        board_open=board_open(trip),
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
        window = get_settings().search_time_window_minutes
        diff = func.abs(_start_min() - f.time_min)
        stmt = stmt.where(func.least(diff, MINUTES_PER_DAY - diff) <= window)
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


def sync_status(trip: Trip) -> None:
    """open/full follows seats and the host's Trip full switch; other states are final."""
    if trip.status in (TripStatus.open, TripStatus.full):
        full = trip.closed or trip.seats_taken >= trip.passenger_seats
        trip.status = TripStatus.full if full else TripStatus.open


async def _hosted_trip(session: AsyncSession, host: User, trip_id: uuid.UUID) -> Trip:
    trip = await session.scalar(select(Trip).where(Trip.id == trip_id).with_for_update())
    if trip is None:
        raise NotFoundError("Trip not found.")
    if trip.host_id != host.id:
        raise ForbiddenError("Only the host can change this trip.")
    if trip.status not in (TripStatus.open, TripStatus.full):
        raise TripNotEditableError(f"This trip is {trip.status.value}.")
    return trip


async def update_trip(
    session: AsyncSession, host: User, trip_id: uuid.UUID, data: TripUpdate
) -> TripOut:
    trip = await _hosted_trip(session, host, trip_id)
    fields = data.model_dump(exclude_unset=True)
    if "passenger_seats" in fields and data.passenger_seats is not None:
        if data.passenger_seats < trip.seats_taken:
            raise SeatsBelowTakenError(
                f"{trip.seats_taken} people are going, so seats cannot be fewer than that."
            )
        trip.passenger_seats = data.passenger_seats
    for key in ("to_place_id", "window_minutes", "joining", "females_only", "cost_shared"):
        if fields.get(key) is not None:
            setattr(trip, key, fields[key])
    if "cost_per_person" in fields:
        trip.cost_per_person = data.cost_per_person
    if data.to_place_id is not None:
        await load_place(session, data.to_place_id)
    if data.pickup:
        trip.pickup = data.pickup
    if data.full is not None:
        trip.closed = data.full
    if data.from_place_id or data.depart_date or data.window_start:
        if data.from_place_id is not None:
            trip.from_place_id = data.from_place_id
        from_place = await load_place(session, trip.from_place_id)
        old_local = trip.departs_at.astimezone(ZoneInfo(trip.timezone))
        tz = ZoneInfo(from_place.timezone)
        departs_at = datetime.combine(
            data.depart_date or old_local.date(), data.window_start or old_local.time(), tz
        )
        if departs_at < datetime.now(UTC):
            raise EditPastDateError("The new date and time are in the past.")
        trip.departs_at, trip.timezone = departs_at, from_place.timezone
    sync_status(trip)
    await session.commit()
    return await _to_out(session, trip, host)


async def delete_trip(session: AsyncSession, host: User, trip_id: uuid.UUID) -> None:
    """Soft delete: the trip is cancelled, live requests end and travellers get an alert."""
    trip = await _hosted_trip(session, host, trip_id)
    trip.status = TripStatus.cancelled
    requests = await session.scalars(
        select(TripRequest).where(
            TripRequest.trip_id == trip.id,
            TripRequest.status.in_((RequestStatus.pending, RequestStatus.accepted)),
        )
    )
    for req in requests:
        if req.status == RequestStatus.accepted:
            notify(
                session,
                user_id=req.requester_id,
                actor_id=host.id,
                kind=AlertKind.trip_cancelled,
                trip_id=trip.id,
                text=f"cancelled {trip.title}",
            )
        req.status = RequestStatus.cancelled
        req.decided_at = datetime.now(UTC)
    await session.commit()


async def set_cohost(
    session: AsyncSession, host: User, trip_id: uuid.UUID, user_id: uuid.UUID | None
) -> TripDetail:
    trip = await _hosted_trip(session, host, trip_id)
    if user_id is not None:
        member = await session.get(TripMember, (trip_id, user_id))
        if member is None or member.role != MemberRole.traveller:
            raise NotATravellerError("Pick someone who is travelling on this trip.")
    trip.cohost_id = user_id
    await session.commit()
    return await get_trip(session, trip_id, host)


async def set_muted(session: AsyncSession, user: User, trip_id: uuid.UUID, muted: bool) -> None:
    member = await session.get(TripMember, (trip_id, user.id))
    if member is None:
        raise ForbiddenError("Only people on the trip can mute it.")
    member.muted = muted
    await session.commit()


def is_manager(trip: Trip, user: User) -> bool:
    """Host or co-host: may see and decide requests."""
    return user.id in (trip.host_id, trip.cohost_id)
