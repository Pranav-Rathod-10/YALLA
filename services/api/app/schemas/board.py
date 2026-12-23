import uuid
from datetime import datetime
from typing import Annotated

from pydantic import Field, StringConstraints

from app.models.enums import MessageKind
from app.schemas.common import Schema, UserSummary


class MessageCreate(Schema):
    text: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=1000)]


class MessageOut(Schema):
    id: uuid.UUID
    kind: MessageKind
    sender: UserSummary | None = Field(description="Null for system lines")
    text: str
    created_at: datetime
    via_ai: bool = Field(description='Show "Sent with AI"; always false when that is off')
