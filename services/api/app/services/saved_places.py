"""Places people name once and reuse: home, work, gym (YAL-071). Home is the profile's home
place, so there is only ever one."""

import uuid

from sqlalchemy import delete, func, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.errors import DomainError, NotFoundError
from app.models import Place, SavedPlace, User
from app.schemas.place import PlaceOut, SavedPlaceOut
from app.services.places import place_columns
from app.services.trips import load_place

HOME = "home"


class TooManySavedPlacesError(DomainError):
    status, code, title = 422, "too_many_saved_places", "Too many saved places"


def clean(label: str) -> str:
    """ "My  Gym" and "gym" are the same place."""
    return " ".join(label.split()).lower().removeprefix("my ")


async def list_saved(session: AsyncSession, user: User) -> list[SavedPlaceOut]:
    """Home first, then the rest by name."""
    out = []
    if user.home_place_id is not None:
        out.append(SavedPlaceOut(label=HOME, place=await load_place(session, user.home_place_id)))
    rows = await session.execute(
        select(SavedPlace.label, *place_columns())
        .join(Place, Place.id == SavedPlace.place_id)
        .where(SavedPlace.user_id == user.id)
        .order_by(SavedPlace.label)
    )
    return out + [
        SavedPlaceOut(label=r.label, place=PlaceOut.model_validate(r, from_attributes=True))
        for r in rows
    ]


async def find_saved(session: AsyncSession, user: User, label: str) -> PlaceOut | None:
    wanted = clean(label)
    return next((s.place for s in await list_saved(session, user) if s.label == wanted), None)


async def save(session: AsyncSession, user: User, label: str, place_id: uuid.UUID) -> SavedPlaceOut:
    label = clean(label)
    place = await load_place(session, place_id)
    if label == HOME:
        user.home_place_id = place_id
    else:
        others = await session.scalar(
            select(func.count()).where(SavedPlace.user_id == user.id, SavedPlace.label != label)
        )
        if (others or 0) >= (most := get_settings().max_saved_places):
            raise TooManySavedPlacesError(f"You can save up to {most} places.")
        stmt = insert(SavedPlace).values(user_id=user.id, label=label, place_id=place_id)
        await session.execute(
            stmt.on_conflict_do_update(
                index_elements=["user_id", "label"], set_={"place_id": place_id}
            )
        )
    await session.commit()
    return SavedPlaceOut(label=label, place=place)


async def remove(session: AsyncSession, user: User, label: str) -> None:
    label = clean(label)
    if label == HOME and user.home_place_id is not None:
        user.home_place_id = None
    else:
        gone = await session.scalar(
            delete(SavedPlace)
            .where(SavedPlace.user_id == user.id, SavedPlace.label == label)
            .returning(SavedPlace.label)
        )
        if gone is None:
            raise NotFoundError("Saved place not found.")
    await session.commit()
