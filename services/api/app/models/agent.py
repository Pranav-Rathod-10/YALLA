import uuid
from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Index, String, text
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, CreatedAt, UUIDPk


class AgentConnection(Base):
    """An AI assistant a person connected. `revoked_at` cuts off every pass issued before it,
    so Disconnect works at once even though the pass itself has not expired."""

    __tablename__ = "agent_connections"

    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    client_id: Mapped[str] = mapped_column(String(300), primary_key=True)
    scopes: Mapped[str] = mapped_column(String(300))
    connected_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=text("now()")
    )
    last_used_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=text("now()")
    )
    revoked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class AgentAction(UUIDPk, CreatedAt, Base):
    """Something an assistant changed for a person: shown to them and counted for daily limits."""

    __tablename__ = "agent_actions"

    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    client_id: Mapped[str] = mapped_column(String(300))
    tool: Mapped[str] = mapped_column(String(40))
    trip_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("trips.id", ondelete="SET NULL"))

    __table_args__ = (Index("ix_agent_actions_user_created", "user_id", "created_at"),)
