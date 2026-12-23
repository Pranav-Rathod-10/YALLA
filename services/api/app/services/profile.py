"""The signed-in user's profile with home place and stats (spec 7.9)."""

from datetime import date

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import aliased

from app.core.errors import NotFoundError
from app.models import Place, Trip, TripMember, User
from app.models.enums import Gender, TripStatus
from app.schemas.user import Me, MeUpdate
from app.services.trips import load_place


def _age(born: date | None, today: date | None = None) -> int | None:
    if born is None:
        return None
    today = today or date.today()
    return today.year - born.year - ((today.month, today.day) < (born.month, born.day))


async def update_me(session: AsyncSession, user: User, data: MeUpdate) -> Me:
    changes = data.model_dump(exclude_unset=True)
    if changes.get("home_place_id") and not await session.get(Place, changes["home_place_id"]):
        raise NotFoundError("Home place not found.")
    for field, value in changes.items():
        setattr(user, field, value)
    if "avatar_url" in changes:
        user.avatar_custom = data.avatar_url is not None
    await session.commit()
    return await me_out(session, user)


async def me_out(session: AsyncSession, user: User) -> Me:
    past = (
        select(Trip.id, Trip.departs_at)
        .join(TripMember, TripMember.trip_id == Trip.id)
        .where(
            TripMember.user_id == user.id,
            Trip.departs_at < func.now(),
            Trip.status != TripStatus.cancelled,
        )
        .subquery()
    )
    trips_count, last_trip_at = (
        await session.execute(select(func.count(), func.max(past.c.departs_at)))
    ).one()
    other = aliased(TripMember)
    buddies = await session.scalar(
        select(func.count(func.distinct(other.user_id))).where(
            other.trip_id.in_(select(past.c.id)), other.user_id != user.id
        )
    )
    home = await load_place(session, user.home_place_id) if user.home_place_id else None
    return Me(
        **{k: getattr(user, k) for k in Me.model_fields if hasattr(User, k)},
        home_place=home,
        onboarded=user.gender != Gender.undisclosed and user.home_place_id is not None,
        age=_age(user.birth_date),
        trips_count=trips_count,
        buddies_count=buddies or 0,
        rating=None,
        last_trip_at=last_trip_at,
    )
