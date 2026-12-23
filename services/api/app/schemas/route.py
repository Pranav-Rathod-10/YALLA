import uuid

from pydantic import Field

from app.schemas.common import Schema


class RouteIn(Schema):
    from_place_id: uuid.UUID
    to_place_id: uuid.UUID
    checkpoint_ids: list[uuid.UUID] = Field([], description="Places to drive through, in order")
    seats: int = Field(2, ge=1, le=6, description="Seats offered; the fair price depends on it")


class RouteOut(Schema):
    drive_minutes: int = Field(description="Driving time without live traffic")
    ride_minutes: int = Field(description="Driving time plus a safety margin; show this one")
    distance_km: float
    suggested_price: int = Field(description="Fair price per seat in your own car, in rupees")
    max_price: int = Field(description="Highest price per seat allowed in your own car")
    polyline: str = Field(description="Encoded polyline, precision 5")
