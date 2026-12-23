import uuid

from sqlalchemy import Boolean, ForeignKey, Index, String
from sqlalchemy import text as sql
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, CreatedAt, UUIDPk
from app.models._types import str_enum
from app.models.enums import MessageKind


class TripMessage(UUIDPk, CreatedAt, Base):
    """A line on a trip's board: a chat message, or a system line such as "Meera N joined."."""

    __tablename__ = "trip_messages"

    trip_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("trips.id", ondelete="CASCADE"))
    sender_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id"))
    kind: Mapped[MessageKind] = mapped_column(str_enum(MessageKind, "message_kind"))
    text: Mapped[str] = mapped_column(String(1000))
    via_ai: Mapped[bool] = mapped_column(Boolean, default=False, server_default=sql("false"))

    __table_args__ = (Index("ix_trip_messages_trip_created", "trip_id", "created_at"),)
