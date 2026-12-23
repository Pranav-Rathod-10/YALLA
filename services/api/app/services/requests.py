"""Join requests. Every seat change locks the trip row (SELECT ... FOR UPDATE) so concurrent
accepts or instant joins can never overbook a trip."""

import uuid
from datetime import UTC, datetime
from typing import Literal

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import aliased

from app.core.errors import ConflictError, DomainError, ForbiddenError, NotFoundError
from app.models import Trip, TripMember, TripRequest, User
from app.models.enums import AlertKind, Joining, MemberRole, RequestStatus, TripStatus
from app.schemas.common import UserSummary
from app.schemas.request import ManagedTraveller, TripRequestOut
from app.services.board import add_system_line
from app.services.eligibility import females_only_block
from app.services.notifications import notify
from app.services.ride import check_time_clash
from app.services.trips import is_manager, sync_status

LIVE = (RequestStatus.pending, RequestStatus.accepted)


class TripFullError(ConflictError):
    code, title = "trip_full", "Trip is full"


class OwnTripError(DomainError):
    code, title = "own_trip", "Cannot request your own trip"


class DuplicateRequestError(ConflictError):
    code, title = "duplicate_request", "Already requested"


class TripClosedError(ConflictError):
    code, title = "trip_closed", "Trip is not open"


class InvalidTransitionError(ConflictError):
    code, title = "invalid_transition", "Request cannot change to that status"


class HostCannotLeaveError(ConflictError):
    code, title = "host_cannot_leave", "The host cannot leave their own trip"


async def _locked_trip(session: AsyncSession, trip_id: uuid.UUID) -> Trip:
    trip = await session.scalar(select(Trip).where(Trip.id == trip_id).with_for_update())
    if trip is None:
        raise NotFoundError("Trip not found.")
    return trip


async def _board_line(session: AsyncSession, trip: Trip, user_id: uuid.UUID, verb: str) -> None:
    user = await session.get(User, user_id)
    add_system_line(session, trip.id, f"{(user.name if user else "") or "Someone"} {verb}.")


def _take_seat(session: AsyncSession, trip: Trip, user_id: uuid.UUID) -> None:
    if trip.closed:
        raise TripFullError("The host marked this trip as full.")
    if trip.seats_taken >= trip.passenger_seats:
        raise TripFullError("No seats left on this trip.")
    trip.seats_taken += 1
    sync_status(trip)
    session.add(TripMember(trip_id=trip.id, user_id=user_id, role=MemberRole.traveller))


async def _free_seat(session: AsyncSession, trip: Trip, user_id: uuid.UUID) -> None:
    trip.seats_taken -= 1
    sync_status(trip)
    member = await session.get(TripMember, (trip.id, user_id))
    if member is not None:
        await session.delete(member)
    if trip.cohost_id == user_id:
        trip.cohost_id = None


async def create_request(
    session: AsyncSession, user: User, trip_id: uuid.UUID, message: str | None
) -> TripRequest:
    trip = await _locked_trip(session, trip_id)
    if trip.host_id == user.id:
        raise OwnTripError("You cannot request your own trip.")
    if trip.status not in (TripStatus.open, TripStatus.full):
        raise TripClosedError("This trip is no longer taking requests.")
    if trip.started_at is not None or trip.departs_at <= datetime.now(UTC):
        raise TripClosedError("This trip has already left.")
    if (blocked := females_only_block(user, trip)) is not None:
        raise blocked

    await check_time_clash(session, user.id, trip)
    req = TripRequest(trip_id=trip.id, requester_id=user.id, message=message or None)
    if trip.joining == Joining.instant:
        _take_seat(session, trip, user.id)
        add_system_line(session, trip.id, f"{user.name or 'Someone'} joined.")
        req.status = RequestStatus.accepted
        req.decided_at = datetime.now(UTC)
    session.add(req)
    try:
        await session.flush()
    except IntegrityError as exc:  # partial unique index on live requests
        await session.rollback()
        raise DuplicateRequestError("You already requested this trip.") from exc
    verb = "joined" if req.status == RequestStatus.accepted else "requested to join"
    notify(
        session,
        user_id=trip.host_id,
        actor_id=user.id,
        kind=AlertKind.request,
        trip_id=trip.id,
        text=f"{verb} your {trip.title}",
    )
    return req


async def decide_request(
    session: AsyncSession,
    host: User,
    request_id: uuid.UUID,
    status: Literal[RequestStatus.accepted, RequestStatus.declined],
) -> TripRequest:
    req = await session.get(TripRequest, request_id)
    if req is None:
        raise NotFoundError("Request not found.")
    trip = await _locked_trip(session, req.trip_id)
    if not is_manager(trip, host):
        raise ForbiddenError("Only the host or co-host can decide on requests.")
    await session.refresh(req, with_for_update=True)
    if req.status != RequestStatus.pending:
        raise InvalidTransitionError(f"Request is already {req.status.value}.")
    if status == RequestStatus.accepted:
        await check_time_clash(session, req.requester_id, trip, other_person=True)
        _take_seat(session, trip, req.requester_id)
        await _board_line(session, trip, req.requester_id, "joined")
    req.status = status
    req.decided_at = datetime.now(UTC)
    accepted = status == RequestStatus.accepted
    notify(
        session,
        user_id=req.requester_id,
        actor_id=host.id,
        kind=AlertKind.accepted if accepted else AlertKind.declined,
        trip_id=trip.id,
        text=f"{'accepted' if accepted else 'declined'} your request for {trip.title}",
    )
    return req


async def cancel_request(session: AsyncSession, user: User, request_id: uuid.UUID) -> TripRequest:
    req = await session.get(TripRequest, request_id)
    if req is None or req.requester_id != user.id:
        raise NotFoundError("Request not found.")
    trip = await _locked_trip(session, req.trip_id)
    await session.refresh(req, with_for_update=True)
    if req.status not in LIVE:
        raise InvalidTransitionError(f"Request is already {req.status.value}.")
    if req.status == RequestStatus.accepted:
        await _free_seat(session, trip, user.id)
        add_system_line(session, trip.id, f"{user.name or 'Someone'} left.")
        req.left_at = datetime.now(UTC)
    req.status = RequestStatus.cancelled
    req.decided_at = datetime.now(UTC)
    return req


async def leave_trip(session: AsyncSession, user: User, trip_id: uuid.UUID) -> None:
    """An accepted traveller drops out: the seat frees up and Manage lists them as dropped out."""
    trip = await _locked_trip(session, trip_id)
    if trip.host_id == user.id:
        raise HostCannotLeaveError("Delete the trip instead of leaving it.")
    req = await session.scalar(
        select(TripRequest)
        .where(
            TripRequest.trip_id == trip_id,
            TripRequest.requester_id == user.id,
            TripRequest.status == RequestStatus.accepted,
        )
        .with_for_update()
    )
    if req is None:
        raise NotFoundError("You are not on this trip.")
    await _free_seat(session, trip, user.id)
    add_system_line(session, trip.id, f"{user.name or 'Someone'} left.")
    req.status = RequestStatus.cancelled
    req.decided_at = req.left_at = datetime.now(UTC)


async def _host_only(session: AsyncSession, host: User, trip_id: uuid.UUID) -> Trip:
    trip = await session.get(Trip, trip_id)
    if trip is None:
        raise NotFoundError("Trip not found.")
    if not is_manager(trip, host):
        raise ForbiddenError("Only the host or co-host can manage this trip.")
    return trip


async def trip_requests(
    session: AsyncSession, host: User, trip_id: uuid.UUID, status: RequestStatus | None
) -> list[TripRequestOut]:
    await _host_only(session, host, trip_id)
    return await list_requests(session, host, "trip", trip_id=trip_id, status=status)


async def trip_travellers(
    session: AsyncSession, host: User, trip_id: uuid.UUID
) -> list[ManagedTraveller]:
    """Travelling (accepted, in join order) first, then people who dropped out."""
    await _host_only(session, host, trip_id)
    travelling = (
        (
            await session.execute(
                select(User)
                .join(TripMember, TripMember.user_id == User.id)
                .where(TripMember.trip_id == trip_id, TripMember.role == MemberRole.traveller)
                .order_by(TripMember.joined_at)
            )
        )
        .scalars()
        .all()
    )
    on_trip = {u.id for u in travelling}
    dropped = (
        (
            await session.execute(
                select(User)
                .join(TripRequest, TripRequest.requester_id == User.id)
                .where(TripRequest.trip_id == trip_id, TripRequest.left_at.is_not(None))
                .order_by(TripRequest.left_at)
            )
        )
        .scalars()
        .all()
    )
    out = [
        ManagedTraveller(user=UserSummary.model_validate(u), status="travelling")
        for u in travelling
    ]
    seen: set[uuid.UUID] = set()
    for u in dropped:
        if u.id not in on_trip and u.id not in seen:
            seen.add(u.id)
            out.append(ManagedTraveller(user=UserSummary.model_validate(u), status="dropped_out"))
    return out


async def list_requests(
    session: AsyncSession,
    user: User,
    direction: Literal["sent", "received", "trip"],
    request_id: uuid.UUID | None = None,
    trip_id: uuid.UUID | None = None,
    status: RequestStatus | None = None,
) -> list[TripRequestOut]:
    requester, host = aliased(User), aliased(User)
    stmt = (
        select(TripRequest, Trip.title, requester, host)
        .join(Trip, Trip.id == TripRequest.trip_id)
        .join(requester, requester.id == TripRequest.requester_id)
        .join(host, host.id == Trip.host_id)
        .order_by(TripRequest.created_at.desc())
    )
    if direction == "sent":
        stmt = stmt.where(TripRequest.requester_id == user.id)
    elif direction == "received":
        stmt = stmt.where(Trip.host_id == user.id)
    # "trip": the caller was already checked as host or co-host of `trip_id`.
    if request_id is not None:
        stmt = stmt.where(TripRequest.id == request_id)
    if trip_id is not None:
        stmt = stmt.where(TripRequest.trip_id == trip_id)
    if status is not None:
        stmt = stmt.where(TripRequest.status == status)
    return [
        TripRequestOut(
            id=r.id,
            trip_id=r.trip_id,
            trip_title=title,
            requester=UserSummary.model_validate(rq),
            host=UserSummary.model_validate(h),
            message=r.message,
            status=r.status,
            created_at=r.created_at,
            decided_at=r.decided_at,
        )
        for r, title, rq, h in (await session.execute(stmt)).all()
    ]


async def request_out(session: AsyncSession, user: User, req: TripRequest) -> TripRequestOut:
    """The request as seen by `user` (requester, host or co-host; callers check access)."""
    direction: Literal["sent", "trip"] = "sent" if req.requester_id == user.id else "trip"
    [out] = await list_requests(session, user, direction, request_id=req.id)
    return out
