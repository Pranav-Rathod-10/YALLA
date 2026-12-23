import uuid

from pydantic import Field

from app.schemas.common import Schema


class PlaceOut(Schema):
    id: uuid.UUID
    name: str
    address: str
    city: str
    timezone: str
    lat: float
    lng: float


class SavedPlaceOut(Schema):
    label: str = Field(description="Lowercase name, e.g. home, work")
    place: PlaceOut


class SavedPlaceIn(Schema):
    place_id: uuid.UUID
