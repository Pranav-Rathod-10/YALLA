import uuid

from pydantic import Field

from app.schemas.common import Schema


class RouteIn(Schema):
    from_place_id: uuid.UUID
    to_place_id: uuid.UUID
    checkpoint_ids: list[uuid.UUID] = Field([], description="Places to drive through, in order")


class RouteOut(Schema):
    drive_minutes: int = Field(description="Driving time without live traffic")
    ride_minutes: int = Field(description="Driving time plus a safety margin; show this one")
    distance_km: float
    polyline: str = Field(description="Encoded polyline, precision 5")
