import uuid
from datetime import date, datetime
from typing import Annotated

from pydantic import Field, StringConstraints

from app.models.enums import Gender
from app.schemas.common import Schema
from app.schemas.place import PlaceOut


class Me(Schema):
    id: uuid.UUID
    phone: str | None
    email: str | None
    avatar_url: str | None
    name: str
    gender: Gender
    gender_verified: bool
    home_place_id: uuid.UUID | None
    home_place: PlaceOut | None
    onboarded: bool = Field(description="Gender and home place are set (onboarding done)")
    car_confirmed_at: datetime | None = Field(description="Set once they may offer their own car")
    created_at: datetime
    age: int | None
    trips_count: int = Field(description="Trips taken (hosted or joined) that have departed")
    buddies_count: int = Field(description="Different people met on those trips")
    rating: float | None = Field(description="Not designed yet (spec 13.5); always null")
    last_trip_at: datetime | None


class MeUpdate(Schema):
    name: str | None = Field(None, min_length=1, max_length=80)
    gender: Gender | None = None
    home_place_id: uuid.UUID | None = None
    birth_date: date | None = None
    avatar_url: Annotated[str | None, StringConstraints(pattern=r"^https://", max_length=500)] = (
        None
    )
