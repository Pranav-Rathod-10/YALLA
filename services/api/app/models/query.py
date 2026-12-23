import uuid
from datetime import datetime

from sqlalchemy import Boolean, DateTime, ForeignKey, Index, String
from sqlalchemy import text as sql
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, CreatedAt, UUIDPk


class TripQuery(UUIDPk, CreatedAt, Base):
    """ "Send Query" (spec 7.4): a question to the host before requesting, with one reply."""

    __tablename__ = "trip_queries"

    trip_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("trips.id", ondelete="CASCADE"))
    asker_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"))
    text: Mapped[str] = mapped_column(String(1024))
    via_ai: Mapped[bool] = mapped_column(Boolean, default=False, server_default=sql("false"))
    reply_via_ai: Mapped[bool] = mapped_column(Boolean, default=False, server_default=sql("false"))
    reply: Mapped[str | None] = mapped_column(String(1024))
    replied_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    __table_args__ = (Index("ix_trip_queries_trip_created", "trip_id", "created_at"),)
