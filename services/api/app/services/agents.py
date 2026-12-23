"""AI assistants acting for a person: connections, daily limits and the activity log (YAL-071)."""

import uuid
from datetime import UTC, datetime, timedelta
from urllib.parse import urlparse

from sqlalchemy import delete, func, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.errors import DomainError, NotFoundError
from app.models import AgentAction, AgentConnection, User
from app.schemas.agent import AgentActionOut, AgentOut, AgentsOut

BOOKING_TOOLS = ("book_ride",)
MESSAGE_TOOLS = ("send_message", "ask_host", "reply_to_question")
RECENT = 50
SEEN_EVERY = timedelta(minutes=1)


class AgentLimitError(DomainError):
    status, code, title = 429, "agent_limit", "Daily limit reached"


async def connect(session: AsyncSession, user: User, client_id: str, scopes: list[str]) -> bool:
    """Record that an assistant was used. False when the person disconnected it.

    A disconnected assistant stays blocked, even with a newer pass: it may hold a refresh token
    that renews itself for years, so only the person can let it back in."""
    row = await session.get(AgentConnection, (user.id, client_id))
    if row is not None and row.revoked_at is not None:
        return False
    now, granted = datetime.now(UTC), " ".join(sorted(scopes))
    if row is None:
        await session.execute(
            insert(AgentConnection)
            .values(user_id=user.id, client_id=client_id, scopes=granted)
            .on_conflict_do_nothing()
        )
    elif row.scopes != granted or now - row.last_used_at > SEEN_EVERY:
        row.scopes, row.last_used_at = granted, now
    await session.commit()
    return True


async def set_blocked(session: AsyncSession, user: User, client_id: str, blocked: bool) -> None:
    row = await session.get(AgentConnection, (user.id, client_id))
    if row is None:
        raise NotFoundError("That assistant is not connected.")
    row.revoked_at = datetime.now(UTC) if blocked else None
    await session.commit()


async def reserve(
    session: AsyncSession, user: User, client_id: str, tool: str, trip_id: uuid.UUID | None
) -> uuid.UUID:
    """Log a change before making it and refuse it when today's limit is used up. The user row
    is locked, so calls sent together cannot slip past the limit."""
    limits = get_settings()
    group, most, what = (
        (BOOKING_TOOLS, limits.agent_daily_bookings, "bookings")
        if tool in BOOKING_TOOLS
        else (MESSAGE_TOOLS, limits.agent_daily_messages, "messages")
    )
    if tool in group:
        await session.execute(
            select(User.id).where(User.id == user.id).with_for_update(key_share=True)
        )
        used = await session.scalar(
            select(func.count()).where(
                AgentAction.user_id == user.id,
                AgentAction.tool.in_(group),
                AgentAction.created_at > datetime.now(UTC) - timedelta(days=1),
            )
        )
        if (used or 0) >= most:
            await session.rollback()
            raise AgentLimitError(
                f"AI assistants can make {most} {what} a day for one person, and that is used up. "
                "The person can still do it themselves in the Yalla app."
            )
    action = AgentAction(user_id=user.id, client_id=client_id, tool=tool, trip_id=trip_id)
    session.add(action)
    await session.commit()
    return action.id


async def release(session: AsyncSession, action_id: uuid.UUID) -> None:
    """The change failed, so it does not count."""
    await session.execute(delete(AgentAction).where(AgentAction.id == action_id))
    await session.commit()


def _name(client_id: str) -> str:
    """Assistants identify themselves with a web address or an opaque id."""
    return urlparse(client_id).hostname or "AI assistant"


async def overview(session: AsyncSession, user: User) -> AgentsOut:
    rows = await session.scalars(
        select(AgentConnection)
        .where(AgentConnection.user_id == user.id)
        .order_by(AgentConnection.last_used_at.desc())
    )
    actions = await session.scalars(
        select(AgentAction)
        .where(AgentAction.user_id == user.id)
        .order_by(AgentAction.created_at.desc())
        .limit(RECENT)
    )
    return AgentsOut(
        agents=[
            AgentOut(
                client_id=r.client_id,
                name=_name(r.client_id),
                scopes=r.scopes.split(),
                connected_at=r.connected_at,
                last_used_at=r.last_used_at,
                disconnected=r.revoked_at is not None,
            )
            for r in rows
        ],
        actions=[AgentActionOut.model_validate(a) for a in actions],
    )
