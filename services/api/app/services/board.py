"""Trip Board (spec 7.12): group chat for the host and accepted travellers.

Posting stays open until `board_open_hours` (48) after the departure window ends, so people can sort out
payments and lost items; after that the board is read-only."""

import uuid
from datetime import UTC, datetime, timedelta

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import aliased

from app.core.config import get_settings
from app.core.errors import ConflictError, ForbiddenError, NotFoundError
from app.models import Trip, TripMember, User
from app.models.board import TripMessage
from app.models.enums import MessageKind, TripStatus
from app.schemas.board import MessageOut
from app.schemas.common import UserSummary

MAX_MESSAGES = 500


class BoardClosedError(ConflictError):
    code, title = "trip_completed", "This trip is over, so the chat is closed"


def board_open(trip: Trip, now: datetime | None = None) -> bool:
    if trip.status in (TripStatus.cancelled, TripStatus.completed):
        return False
    ends = trip.departs_at + timedelta(minutes=trip.window_minutes)
    return (now or datetime.now(UTC)) < ends + timedelta(hours=get_settings().board_open_hours)


def add_system_line(session: AsyncSession, trip_id: uuid.UUID, text: str) -> None:
    session.add(TripMessage(trip_id=trip_id, kind=MessageKind.system, text=text))


async def _member_trip(session: AsyncSession, user: User, trip_id: uuid.UUID) -> Trip:
    trip = await session.get(Trip, trip_id)
    if trip is None:
        raise NotFoundError("Trip not found.")
    if await session.get(TripMember, (trip_id, user.id)) is None:
        raise ForbiddenError("Only people on the trip can use its board.")
    return trip


async def list_messages(
    session: AsyncSession,
    user: User,
    trip_id: uuid.UUID,
    before: datetime | None = None,
    limit: int = MAX_MESSAGES,
) -> list[MessageOut]:
    """Oldest first. `before` pages back through long boards."""
    await _member_trip(session, user, trip_id)
    sender = aliased(User)
    stmt = (
        select(TripMessage, sender)
        .outerjoin(sender, sender.id == TripMessage.sender_id)
        .where(TripMessage.trip_id == trip_id)
        .order_by(TripMessage.created_at.desc(), TripMessage.id.desc())
        .limit(limit)
    )
    if before is not None:
        stmt = stmt.where(TripMessage.created_at < before)
    rows = (await session.execute(stmt)).all()
    return [_out(m, s) for m, s in reversed(rows)]


async def post_message(
    session: AsyncSession, user: User, trip_id: uuid.UUID, text: str, via_ai: bool = False
) -> MessageOut:
    trip = await _member_trip(session, user, trip_id)
    if not board_open(trip):
        raise BoardClosedError("This trip is over, so the chat is closed.")
    msg = TripMessage(
        trip_id=trip_id, sender_id=user.id, kind=MessageKind.message, text=text, via_ai=via_ai
    )
    session.add(msg)
    await session.commit()
    await session.refresh(msg)
    return _out(msg, user)


def _out(msg: TripMessage, sender: User | None) -> MessageOut:
    return MessageOut(
        id=msg.id,
        kind=msg.kind,
        sender=UserSummary.model_validate(sender) if sender else None,
        text=msg.text,
        created_at=msg.created_at,
        via_ai=msg.via_ai and get_settings().show_sent_with_ai,
    )
