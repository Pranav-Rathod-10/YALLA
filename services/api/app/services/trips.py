import uuid
from datetime import UTC, datetime, timedelta
from typing import Any
from zoneinfo import ZoneInfo

from sqlalchemy import Select, case, delete, func, literal, select, union_all
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import aliased

from app.core.config import get_settings
from app.core.errors import ConflictError, DomainError, ForbiddenError, NotFoundError
from app.models import Place, SavedTrip, Trip, TripCheckpoint, TripMember, TripRequest, User
from app.models.enums import AlertKind, MemberRole, RequestStatus, RideType, TripStatus
from app.schemas.common import UserSummary
from app.schemas.place import PlaceOut
from app.schemas.route import RouteIn, RouteOut
from app.schemas.trip import MyRequest, TripCreate, TripDetail, TripOut, TripUpdate
from app.schemas.trip_filters import TripFilters
from app.services.board import add_system_line, board_open
from app.services.eligibility import can_request
from app.services.geo import LatLng, place_point, point, within
from app.services.notifications import notify
from app.services.own_car import PriceRaisedError, check_driver, check_price, fair_price
from app.services.places import place_columns
from app.services.ride import arrives_at, check_time_clash, ride_minutes
from app.services.router import RouteProvider, find_route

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


class TooManyCheckpointsError(DomainError):
    status, code, title = 422, "too_many_checkpoints", "Too many checkpoints"


class TooManySeatsError(DomainError):
    status, code, title = 422, "too_many_seats", "Too many seats"


class SamePlaceError(DomainError):
    status, code, title = 422, "same_place", "Start and destination are the same"


class RouteUnavailableError(DomainError):
    status, code, title = 503, "route_unavailable", "No route right now"


class TooEarlyError(ConflictError):
    code, title = "too_early", "Too early to start"


async def load_place(session: AsyncSession, place_id: uuid.UUID) -> PlaceOut:
    row = (
        await session.execute(select(*place_columns()).where(Place.id == place_id))
    ).one_or_none()
    if row is None:
        raise NotFoundError("Place not found.")
    return PlaceOut.model_validate(row, from_attributes=True)


LIST_AVATARS = 4


def _check_seats(ride_type: RideType, seats: int) -> None:
    s = get_settings()
    own_car = ride_type == RideType.own_car
    most = s.own_car_max_seats if own_car else s.cab_max_seats
    if seats > most:
        raise TooManySeatsError(
            f"You can offer up to {most} seats in {'a car' if own_car else 'a cab'}."
        )


def _check_ends(start: PlaceOut, end: PlaceOut) -> None:
    if start.id == end.id:
        raise SamePlaceError("Choose a destination that is different from the start.")


async def load_checkpoints(session: AsyncSession, trip_id: uuid.UUID) -> list[PlaceOut]:
    stmt = (
        select(*place_columns())
        .join(TripCheckpoint, TripCheckpoint.place_id == Place.id)
        .where(TripCheckpoint.trip_id == trip_id)
        .order_by(TripCheckpoint.position)
    )
    return [PlaceOut.model_validate(r, from_attributes=True) for r in await session.execute(stmt)]


async def _load_checkpoints(session: AsyncSession, ids: list[uuid.UUID]) -> list[PlaceOut]:
    if len(ids) > (most := get_settings().max_checkpoints):
        raise TooManyCheckpointsError(f"You can add up to {most} checkpoints.")
    return [await load_place(session, i) for i in ids]


async def _set_checkpoints(session: AsyncSession, trip_id: uuid.UUID, ids: list[uuid.UUID]) -> None:
    await session.execute(delete(TripCheckpoint).where(TripCheckpoint.trip_id == trip_id))
    session.add_all(
        TripCheckpoint(trip_id=trip_id, position=n, place_id=i) for n, i in enumerate(ids, 1)
    )


def _points(*places: PlaceOut) -> list[LatLng]:
    return [LatLng(p.lat, p.lng) for p in places]


async def preview_route(
    session: AsyncSession, provider: RouteProvider | None, data: RouteIn
) -> RouteOut:
    start = await load_place(session, data.from_place_id)
    end = await load_place(session, data.to_place_id)
    via = await _load_checkpoints(session, data.checkpoint_ids)
    found = await find_route(provider, _points(start, *via, end))
    if found is None:
        raise RouteUnavailableError("We could not work out the route. You can still post the trip.")
    price = fair_price(found.distance_m, data.seats)
    return RouteOut(
        drive_minutes=found.drive_minutes,
        ride_minutes=ride_minutes(found.drive_minutes) or found.drive_minutes,
        distance_km=round(found.distance_m / 1000, 1),
        polyline=found.polyline,
        suggested_price=price.suggested,
        max_price=price.most,
    )


async def _apply_route(
    trip: Trip, provider: RouteProvider | None, start: PlaceOut, via: list[PlaceOut], end: PlaceOut
) -> None:
    found = await find_route(provider, _points(start, *via, end))
    trip.drive_minutes = found.drive_minutes if found else None
    trip.distance_m = found.distance_m if found else None
    trip.route_polyline = found.polyline if found else None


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
    arrival = arrives_at(trip)
    return TripOut(
        **{k: getattr(trip, k) for k in TripOut.model_fields if hasattr(Trip, k)}
        | {"departs_at": departs_at},
        checkpoints=await load_checkpoints(session, trip.id),
        distance_km=None if trip.distance_m is None else round(trip.distance_m / 1000, 1),
        ride_minutes=ride_minutes(trip.drive_minutes),
        arrives_at=arrival and arrival.astimezone(tz),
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


async def create_trip(
    session: AsyncSession, host: User, data: TripCreate, provider: RouteProvider | None = None
) -> TripOut:
    to_place = await load_place(session, data.to_place_id)
    from_place = await load_place(session, data.from_place_id)
    _check_ends(from_place, to_place)
    via = await _load_checkpoints(session, data.checkpoint_ids)
    # The host enters local date and time at the pickup; store the instant (ADR 0006).
    departs_at = datetime.combine(
        data.depart_date, data.window_start, ZoneInfo(from_place.timezone)
    )
    if departs_at < datetime.now(UTC):
        raise PastDateError("Past dates cannot be posted.")
    own_car = data.ride_type == RideType.own_car
    _check_seats(data.ride_type, data.passenger_seats)
    if own_car and data.car_confirmed and host.car_confirmed_at is None:
        host.car_confirmed_at = datetime.now(UTC)
    trip = Trip(
        id=uuid.uuid4(),
        host_id=host.id,
        ride_type=data.ride_type,
        title=data.title or f"Trip to {to_place.name}",
        tag="Own car" if own_car else "Cab trip",
        from_place_id=data.from_place_id,
        to_place_id=data.to_place_id,
        pickup=data.pickup or from_place.name,
        departs_at=departs_at,
        timezone=from_place.timezone,
        window_minutes=data.window_minutes,
        passenger_seats=data.passenger_seats,
        seats_taken=0,
        vehicle=(data.vehicle or "").strip() or ("Own car" if own_car else "Cab"),
        cost_per_person=data.cost_per_person,
        cost_shared=data.cost_shared,
        joining=data.joining,
        females_only=data.females_only,
    )
    await _apply_route(trip, provider, from_place, via, to_place)
    check_price(trip, from_place, to_place)
    await check_driver(session, host, trip)
    await check_time_clash(session, host.id, trip)
    session.add(trip)
    await session.flush()
    await _set_checkpoints(session, trip.id, data.checkpoint_ids)
    session.add(TripMember(trip_id=trip.id, user_id=host.id, role=MemberRole.host))
    await session.commit()
    return await _to_out(session, trip, host)


def _start_min() -> Any:
    """Minutes since local midnight of the window start (spec: startMin)."""
    local = func.timezone(Trip.timezone, Trip.departs_at)
    return func.extract("hour", local) * 60 + func.extract("minute", local)


START, END = 0, 1_000  # positions around the checkpoints, which count 1, 2, ...


def _stops() -> Any:
    """Every place a trip passes: start, checkpoints, destination."""
    return union_all(
        select(
            Trip.id.label("trip_id"), literal(START).label("pos"), Trip.from_place_id.label("p")
        ),
        select(TripCheckpoint.trip_id, TripCheckpoint.position, TripCheckpoint.place_id),
        select(Trip.id, literal(END), Trip.to_place_id),
    ).subquery()


def _near_stop(
    place: Any,
    *,
    place_id: uuid.UUID | None,
    near: LatLng | None,
    text: str | None,
    radius_km: float,
) -> Any:
    """Match by distance (ADR 0003). Free text is only a fallback for clients without a place."""
    if place_id is not None:
        return within(place.location, place_point(place_id), radius_km)
    if near is not None:
        return within(place.location, point(near), radius_km)
    if text and text.strip().lower() != CURRENT_LOCATION:
        return place.name.icontains(text.strip())
    return None


def _along_route(f: TripFilters) -> Any:
    """Riders may get in at the start or a checkpoint and out at a later one or the end."""
    a, b = _stops(), _stops()
    pickup, drop = aliased(Place), aliased(Place)
    get_in = _near_stop(
        pickup,
        place_id=f.from_place_id,
        near=f.from_near,
        text=f.from_text,
        radius_km=f.from_radius_km or f.radius_km or get_settings().search_radius_default_km,
    )
    get_out = _near_stop(
        drop,
        place_id=f.to_place_id,
        near=f.to_near,
        text=f.to_text,
        radius_km=f.to_radius_km or f.radius_km or get_settings().search_radius_default_km,
    )
    if get_in is None and get_out is None:
        return None
    stmt = select(literal(1)).select_from(a).join(b, b.c.trip_id == a.c.trip_id)
    stmt = stmt.where(a.c.trip_id == Trip.id, a.c.pos < b.c.pos)
    if get_in is not None:
        stmt = stmt.join(pickup, pickup.id == a.c.p).where(get_in)
    if get_out is not None:
        stmt = stmt.join(drop, drop.id == b.c.p).where(get_out)
    return stmt.correlate(Trip).exists()


def filtered(stmt: Select[Trip], f: TripFilters) -> Select[Trip]:
    # Only trips people can still join: not cancelled or completed, not already left (YAL-B05).
    stmt = stmt.where(
        Trip.status.in_((TripStatus.open, TripStatus.full)),
        Trip.departs_at > func.now(),
        Trip.started_at.is_(None),
    )
    if f.departs_after is not None:
        stmt = stmt.where(Trip.departs_at >= f.departs_after)
    if f.departs_before is not None:
        stmt = stmt.where(Trip.departs_at <= f.departs_before)
    if f.ride_type is not None:
        stmt = stmt.where(Trip.ride_type == f.ride_type)
    if f.on_date is not None:
        stmt = stmt.where(func.date(func.timezone(Trip.timezone, Trip.departs_at)) == f.on_date)
    if (on_the_way := _along_route(f)) is not None:
        stmt = stmt.where(on_the_way)
    if f.time_min is not None:
        # Distance on a 24 h clock: 23:30 and 00:00 are 30 minutes apart, not 1410 (YAL-B01).
        window = get_settings().search_time_window_minutes
        diff = func.abs(_start_min() - f.time_min)
        stmt = stmt.where(func.least(diff, MINUTES_PER_DAY - diff) <= window)
    return stmt


async def auto_radius(session: AsyncSession, f: TripFilters) -> TripFilters:
    """Both ends known and far apart: search wider, because "Pune to Mumbai" means the cities."""
    start = place_point(f.from_place_id) if f.from_place_id else f.from_near and point(f.from_near)
    end = place_point(f.to_place_id) if f.to_place_id else f.to_near and point(f.to_near)
    if f.radius_km is not None or start is None or end is None:
        return f
    limits = get_settings()
    metres = await session.scalar(select(func.ST_Distance(start, end)))
    if (metres or 0) < limits.intercity_from_km * 1000:
        return f
    return f.model_copy(update={"radius_km": limits.intercity_radius_km})


async def list_trips(session: AsyncSession, f: TripFilters, viewer: User) -> list[TripOut]:
    f = await auto_radius(session, f)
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
    session: AsyncSession,
    host: User,
    trip_id: uuid.UUID,
    data: TripUpdate,
    provider: RouteProvider | None = None,
) -> TripOut:
    trip = await _hosted_trip(session, host, trip_id)
    fields = data.model_dump(exclude_unset=True)
    price_before = trip.cost_per_person
    if "passenger_seats" in fields and data.passenger_seats is not None:
        _check_seats(trip.ride_type, data.passenger_seats)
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
    if data.vehicle and data.vehicle.strip():
        trip.vehicle = data.vehicle.strip()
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
    if data.from_place_id or data.to_place_id or data.checkpoint_ids is not None:
        if data.checkpoint_ids is not None:
            via = await _load_checkpoints(session, data.checkpoint_ids)
            await _set_checkpoints(session, trip.id, data.checkpoint_ids)
        else:
            via = await load_checkpoints(session, trip.id)
        start = await load_place(session, trip.from_place_id)
        end = await load_place(session, trip.to_place_id)
        _check_ends(start, end)
        await _apply_route(trip, provider, start, via, end)
    if fields.keys() & {"from_place_id", "to_place_id", "checkpoint_ids"} or (
        data.depart_date or data.window_start
    ):
        await check_driver(session, host, trip)
        await check_time_clash(session, host.id, trip)
    if trip.ride_type == RideType.own_car:
        if trip.seats_taken and (trip.cost_per_person or 0) > (price_before or 0):
            raise PriceRaisedError("People already booked, so the price can only go down.")
        check_price(
            trip,
            await load_place(session, trip.from_place_id),
            await load_place(session, trip.to_place_id),
        )
    sync_status(trip)
    await session.commit()
    return await _to_out(session, trip, host)


async def start_trip(session: AsyncSession, user: User, trip_id: uuid.UUID) -> TripDetail:
    trip = await session.scalar(select(Trip).where(Trip.id == trip_id).with_for_update())
    if trip is None:
        raise NotFoundError("Trip not found.")
    if not is_manager(trip, user):
        raise ForbiddenError("Only the host or co-host can start the ride.")
    if trip.status not in (TripStatus.open, TripStatus.full):
        raise TripNotEditableError(f"This trip is {trip.status.value}.")
    if trip.started_at is None:  # tapping twice keeps the first time
        now = datetime.now(UTC)
        early = timedelta(minutes=get_settings().start_early_minutes)
        if now < trip.departs_at - early:
            raise TooEarlyError("You can start the ride closer to the departure time.")
        trip.started_at = now
        add_system_line(session, trip.id, f"{user.name or 'The host'} started the ride.")
        await session.commit()
    return await get_trip(session, trip_id, user)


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
