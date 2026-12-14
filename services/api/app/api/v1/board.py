import uuid
from datetime import datetime
from typing import Annotated

from fastapi import APIRouter, Query, status

from app.api.deps import CurrentUser, SessionDep
from app.schemas.board import MessageCreate, MessageOut
from app.services import board

router = APIRouter(prefix="/trips/{trip_id}/messages", tags=["board"])


@router.get("")
async def list_messages(
    trip_id: uuid.UUID,
    user: CurrentUser,
    session: SessionDep,
    before: datetime | None = None,
    limit: Annotated[int, Query(ge=1, le=board.MAX_MESSAGES)] = board.MAX_MESSAGES,
) -> list[MessageOut]:
    """The trip's board, oldest first. Host and accepted travellers only."""
    return await board.list_messages(session, user, trip_id, before, limit)


@router.post("", status_code=status.HTTP_201_CREATED)
async def post_message(
    trip_id: uuid.UUID, body: MessageCreate, user: CurrentUser, session: SessionDep
) -> MessageOut:
    return await board.post_message(session, user, trip_id, body.text)
