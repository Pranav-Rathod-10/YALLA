import uuid
from datetime import date, datetime, time
from typing import Annotated, Literal

from pydantic import Field

from app.models.enums import Joining, RequestStatus, RideType, TripStatus
from app.schemas.common import Schema, UserSummary
from app.schemas.place import PlaceOut

MAX_RUPEES = 100_000
Price = Annotated[int | None, Field(ge=0, le=MAX_RUPEES, description="Rupees per person")]


class TripCreate(Schema):
    ride_type: RideType = RideType.cab
    from_place_id: uuid.UUID
    to_place_id: uuid.UUID
    depart_date: date = Field(description="Local date at the pickup place")
    window_start: time = Field(description="Local start of the departure window")
    window_minutes: Literal[15, 30] = 30
    passenger_seats: Annotated[
        int, Field(ge=1, le=6, description="Passenger seats, host not counted; a cab has 3")
    ] = 2
    joining: Joining = Joining.approval
    females_only: bool = False
    cost_shared: bool = True
    cost_per_person: Price = None
    title: Annotated[str | None, Field(max_length=120)] = None
    pickup: Annotated[str | None, Field(max_length=255)] = None
    vehicle: Annotated[str | None, Field(max_length=40, description="e.g. White Swift")] = None
    car_confirmed: bool = Field(
        False, description="First own car ride: licence, private car and passenger insurance"
    )
    checkpoint_ids: list[uuid.UUID] = Field([], description="Places to drive through, in order")


class TripUpdate(Schema):
    """Host edit (spec 7.13). Every field is optional; same rules as TripCreate."""

    from_place_id: uuid.UUID | None = None
    to_place_id: uuid.UUID | None = None
    depart_date: date | None = None
    window_start: time | None = None
    window_minutes: Literal[15, 30] | None = None
    passenger_seats: Annotated[int | None, Field(ge=1, le=6)] = None
    joining: Joining | None = None
    females_only: bool | None = None
    cost_shared: bool | None = None
    cost_per_person: Price = None
    vehicle: Annotated[str | None, Field(max_length=40)] = None
    pickup: Annotated[str | None, Field(max_length=255)] = None
    checkpoint_ids: list[uuid.UUID] | None = Field(None, description="Replaces the whole list")
    full: bool | None = Field(None, description="Trip full switch: block new joins")


class CohostIn(Schema):
    user_id: uuid.UUID


class MyRequest(Schema):
    id: uuid.UUID
    status: RequestStatus


class TripOut(Schema):
    id: uuid.UUID
    ride_type: RideType
    title: str
    tag: str | None
    from_place: PlaceOut
    to_place: PlaceOut
    pickup: str
    departs_at: datetime = Field(description="Window start, ISO 8601 in the trip's timezone")
    window_ends_at: datetime
    checkpoints: list[PlaceOut] = Field(description="Places on the way, in order")
    distance_km: float | None
    drive_minutes: int | None = Field(description="Driving time without live traffic")
    ride_minutes: int | None = Field(description="Driving time plus a safety margin; show this")
    route_polyline: str | None = Field(description="Encoded polyline, precision 5")
    started_at: datetime | None = Field(description="When the host started the ride")
    arrives_at: datetime | None = Field(
        description="Expected arrival right now: from the real start, else the booked time, "
        "else from now when running late"
    )
    timezone: str
    window_minutes: int
    passenger_seats: int
    seats_taken: int
    seats_left: int
    vehicle: str
    cost_per_person: int | None
    cost_shared: bool
    joining: Joining
    females_only: bool
    status: TripStatus
    full: bool = Field(description="The host switched Trip full on")
    cohost_id: uuid.UUID | None
    muted: bool = Field(description="The viewer muted this trip's notifications")
    board_open: bool = Field(
        description="People on the trip can still post; false 48 h after the trip (frozen)"
    )
    host: UserSummary
    can_request: bool = Field(description="Whether the viewer may request this trip")
    travellers: list[UserSummary] = Field(
        description="Host first, then accepted travellers. List items carry at most 4."
    )
    saved: bool = Field(description="The viewer saved this trip")
    is_host: bool
    is_traveller: bool = Field(description="The viewer is an accepted traveller")
    my_request: MyRequest | None = Field(description="The viewer's latest request on this trip")


class TripDetail(TripOut):
    pass
