import uuid
from datetime import datetime

from pydantic import Field

from app.schemas.common import Schema


class AgentOut(Schema):
    client_id: str
    name: str
    scopes: list[str]
    connected_at: datetime
    last_used_at: datetime
    disconnected: bool = Field(description="Blocked until you allow it again")


class AgentActionOut(Schema):
    id: uuid.UUID
    client_id: str
    tool: str
    trip_id: uuid.UUID | None
    created_at: datetime


class AgentsOut(Schema):
    agents: list[AgentOut]
    actions: list[AgentActionOut] = Field(description="Latest changes made by agents, newest first")
