"""Queries (spec 7.4, 7.14): a rider asks the host a question before requesting.

The spec left the reply flow undesigned; proposal 0003 adds one reply from the host or
co-host. Longer conversations happen on the Trip Board once someone joins."""

import uuid
from datetime import UTC, datetime

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.errors import ForbiddenError, NotFoundError
from app.models import Trip, User
from app.models.enums import AlertKind
from app.models.query import TripQuery
from app.schemas.common import UserSummary
from app.schemas.query import QueryOut
from app.services.notifications import notify
from app.services.requests import OwnTripError
from app.services.trips import is_manager


async def _trip(session: AsyncSession, trip_id: uuid.UUID) -> Trip:
    trip = await session.get(Trip, trip_id)
    if trip is None:
        raise NotFoundError("Trip not found.")
    return trip


async def ask(
    session: AsyncSession, user: User, trip_id: uuid.UUID, text: str, via_ai: bool = False
) -> QueryOut:
    trip = await _trip(session, trip_id)
    if trip.host_id == user.id:
        raise OwnTripError("You cannot send a query on your own trip.")
    query = TripQuery(trip_id=trip_id, asker_id=user.id, text=text, via_ai=via_ai)
    session.add(query)
    notify(
        session,
        user_id=trip.host_id,
        actor_id=user.id,
        kind=AlertKind.query,
        trip_id=trip_id,
        text=f"asked about {trip.title}",
    )
    await session.commit()
    await session.refresh(query)
    return _out(query, user)


async def list_queries(session: AsyncSession, user: User, trip_id: uuid.UUID) -> list[QueryOut]:
    """Host and co-host see every query; anyone else sees only their own."""
    trip = await _trip(session, trip_id)
    stmt = (
        select(TripQuery, User)
        .join(User, User.id == TripQuery.asker_id)
        .where(TripQuery.trip_id == trip_id)
        .order_by(TripQuery.created_at)
    )
    if not is_manager(trip, user):
        stmt = stmt.where(TripQuery.asker_id == user.id)
    return [_out(q, asker) for q, asker in (await session.execute(stmt)).all()]


async def reply(
    session: AsyncSession,
    user: User,
    trip_id: uuid.UUID,
    query_id: uuid.UUID,
    text: str,
    via_ai: bool = False,
) -> QueryOut:
    trip = await _trip(session, trip_id)
    query = await session.get(TripQuery, query_id)
    if query is None or query.trip_id != trip_id:
        raise NotFoundError("Query not found.")
    if not is_manager(trip, user):
        raise ForbiddenError("Only the host or co-host can reply.")
    query.reply, query.replied_at = text, datetime.now(UTC)
    query.reply_via_ai = via_ai
    notify(
        session,
        user_id=query.asker_id,
        actor_id=user.id,
        kind=AlertKind.query,
        trip_id=trip_id,
        text=f"replied to your query about {trip.title}",
    )
    await session.commit()
    asker = await session.get(User, query.asker_id)
    return _out(query, asker)


def _out(query: TripQuery, asker: User | None) -> QueryOut:
    show = get_settings().show_sent_with_ai
    return QueryOut(
        id=query.id,
        trip_id=query.trip_id,
        asker=UserSummary.model_validate(asker),
        text=query.text,
        reply=query.reply,
        created_at=query.created_at,
        replied_at=query.replied_at,
        via_ai=query.via_ai and show,
        reply_via_ai=query.reply_via_ai and show,
    )
