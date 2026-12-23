import uuid
from datetime import date, datetime

from sqlalchemy import Boolean, Date, DateTime, ForeignKey, String, text
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, CreatedAt, UUIDPk
from app.models._types import str_enum
from app.models.enums import Gender


class User(UUIDPk, CreatedAt, Base):
    __tablename__ = "users"

    # Optional: Clerk users may sign in with email or Google only (GAP-02).
    phone: Mapped[str | None] = mapped_column(String(20), unique=True)
    email: Mapped[str | None] = mapped_column(String(254), unique=True)
    avatar_url: Mapped[str | None] = mapped_column(String(500))
    # Set when the person chose their own photo, so the sign-in provider's one stops replacing it.
    avatar_custom: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default=text("false")
    )
    birth_date: Mapped[date | None] = mapped_column(Date)
    clerk_user_id: Mapped[str | None] = mapped_column(String(64), unique=True)
    name: Mapped[str] = mapped_column(String(80), default="")
    gender: Mapped[Gender] = mapped_column(str_enum(Gender, "gender"), default=Gender.undisclosed)
    gender_verified: Mapped[bool] = mapped_column(Boolean, default=False)
    home_place_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("places.id"))
    # When they said they have a licence, a private car and passenger insurance (YAL-076).
    car_confirmed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class SavedPlace(Base):
    """A named place such as "work". Home lives on the user (`home_place_id`)."""

    __tablename__ = "saved_places"

    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    label: Mapped[str] = mapped_column(String(40), primary_key=True)
    place_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("places.id"))
