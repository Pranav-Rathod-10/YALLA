import uuid
from datetime import datetime

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    SmallInteger,
    String,
    Text,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, CreatedAt, UUIDPk
from app.models._types import str_enum
from app.models.enums import Joining, MemberRole, RequestStatus, RideType, TripStatus


class Trip(UUIDPk, CreatedAt, Base):
    """A shared cab trip. See docs/architecture/data-model.md."""

    __tablename__ = "trips"

    host_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"), index=True)
    ride_type: Mapped[RideType] = mapped_column(
        str_enum(RideType, "ride_type"), default=RideType.cab, server_default=RideType.cab.value
    )
    title: Mapped[str] = mapped_column(String(120))
    tag: Mapped[str | None] = mapped_column(String(40))
    from_place_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("places.id"))
    to_place_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("places.id"))
    pickup: Mapped[str] = mapped_column(String(255))
    # Start of the departure window as an instant, plus the pickup's IANA zone (ADR 0006).
    departs_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    timezone: Mapped[str] = mapped_column(String(64))
    window_minutes: Mapped[int] = mapped_column(SmallInteger)
    # One seat model (YAL-B03): passengers only, the host is never counted.
    passenger_seats: Mapped[int] = mapped_column(SmallInteger)
    seats_taken: Mapped[int] = mapped_column(SmallInteger, default=0)
    vehicle: Mapped[str] = mapped_column(String(40), default="Cab")
    cost_per_person: Mapped[int | None] = mapped_column(Integer)
    cost_shared: Mapped[bool] = mapped_column(Boolean, default=True)
    joining: Mapped[Joining] = mapped_column(str_enum(Joining, "joining"), default=Joining.approval)
    females_only: Mapped[bool] = mapped_column(Boolean, default=False)
    status: Mapped[TripStatus] = mapped_column(
        str_enum(TripStatus, "trip_status"), default=TripStatus.open
    )
    # The host's "Trip full" switch: no more joins even with seats left (spec 7.11).
    closed: Mapped[bool] = mapped_column(Boolean, default=False, server_default=text("false"))
    # A traveller the host trusts to accept and decline requests (spec 7.14).
    cohost_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id"))

    # Road route through the checkpoints; empty when no maps provider answered (YAL-070).
    drive_minutes: Mapped[int | None] = mapped_column(Integer)
    distance_m: Mapped[int | None] = mapped_column(Integer)
    route_polyline: Mapped[str | None] = mapped_column(Text)
    # When the host tapped Start ride. Until then the arrival time moves with the clock.
    started_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    __table_args__ = (
        CheckConstraint("window_minutes IN (15, 30)", name="window_minutes"),
        CheckConstraint("passenger_seats BETWEEN 1 AND 6", name="passenger_seats"),
        CheckConstraint("seats_taken BETWEEN 0 AND passenger_seats", name="seats_taken"),
        CheckConstraint("cost_per_person IS NULL OR cost_per_person >= 0", name="cost"),
        Index("ix_trips_status_departs_at", "status", "departs_at"),
    )


class TripCheckpoint(Base):
    """A place the host drives through, in order (1, 2, ...)."""

    __tablename__ = "trip_checkpoints"

    trip_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("trips.id", ondelete="CASCADE"), primary_key=True
    )
    position: Mapped[int] = mapped_column(SmallInteger, primary_key=True)
    place_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("places.id"))


class TripMember(Base):
    __tablename__ = "trip_members"

    trip_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("trips.id", ondelete="CASCADE"), primary_key=True
    )
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"), primary_key=True)
    role: Mapped[MemberRole] = mapped_column(str_enum(MemberRole, "member_role"))
    joined_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=text("now()")
    )
    # Muted: alerts are still listed, but no push notifications for this trip.
    muted: Mapped[bool] = mapped_column(Boolean, default=False, server_default=text("false"))


class TripRequest(UUIDPk, CreatedAt, Base):
    __tablename__ = "trip_requests"

    trip_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("trips.id", ondelete="CASCADE"))
    requester_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"))
    message: Mapped[str | None] = mapped_column(String(1024))
    status: Mapped[RequestStatus] = mapped_column(
        str_enum(RequestStatus, "request_status"), default=RequestStatus.pending
    )
    decided_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    # Set when an accepted traveller leaves: they show under "Dropped out" in Manage.
    left_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    __table_args__ = (
        Index(
            "uq_trip_requests_live",
            "trip_id",
            "requester_id",
            unique=True,
            postgresql_where=text("status IN ('pending', 'accepted')"),
        ),
        Index("ix_trip_requests_requester", "requester_id", "created_at"),
        Index("ix_trip_requests_trip_status", "trip_id", "status"),
    )


class SavedTrip(Base):
    __tablename__ = "saved_trips"

    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"), primary_key=True)
    trip_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("trips.id", ondelete="CASCADE"), primary_key=True
    )
