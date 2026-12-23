import uuid
from datetime import datetime
from typing import Annotated

from pydantic import Field, StringConstraints

from app.schemas.common import Schema, UserSummary

QueryText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=1024)]


class QueryCreate(Schema):
    text: QueryText


class QueryReply(Schema):
    text: QueryText


class QueryOut(Schema):
    id: uuid.UUID
    trip_id: uuid.UUID
    asker: UserSummary
    text: str
    reply: str | None
    created_at: datetime
    replied_at: datetime | None
    via_ai: bool = Field(description='Show "Sent with AI" on the question')
    reply_via_ai: bool = Field(description='Show "Sent with AI" on the reply')
