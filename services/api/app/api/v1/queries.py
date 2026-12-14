import uuid

from fastapi import APIRouter, status

from app.api.deps import CurrentUser, SessionDep
from app.schemas.query import QueryCreate, QueryOut, QueryReply
from app.services import queries

router = APIRouter(prefix="/trips/{trip_id}/queries", tags=["queries"])


@router.post("", status_code=status.HTTP_201_CREATED)
async def ask(
    trip_id: uuid.UUID, body: QueryCreate, user: CurrentUser, session: SessionDep
) -> QueryOut:
    """Send Query: ask the host something before requesting."""
    return await queries.ask(session, user, trip_id, body.text)


@router.get("")
async def list_queries(
    trip_id: uuid.UUID, user: CurrentUser, session: SessionDep
) -> list[QueryOut]:
    return await queries.list_queries(session, user, trip_id)


@router.post("/{query_id}/reply")
async def reply(
    trip_id: uuid.UUID,
    query_id: uuid.UUID,
    body: QueryReply,
    user: CurrentUser,
    session: SessionDep,
) -> QueryOut:
    return await queries.reply(session, user, trip_id, query_id, body.text)
