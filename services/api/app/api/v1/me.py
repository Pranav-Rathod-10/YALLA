from typing import Annotated

from fastapi import APIRouter, Path, Response, status

from app.api.deps import CurrentUser, SessionDep
from app.schemas.agent import AgentsOut
from app.schemas.alert import AlertOut
from app.schemas.place import SavedPlaceIn, SavedPlaceOut
from app.schemas.user import Me, MeUpdate
from app.services import agents, notifications, profile, saved_places

router = APIRouter(prefix="/me", tags=["me"])


@router.get("")
async def get_me(user: CurrentUser, session: SessionDep) -> Me:
    return await profile.me_out(session, user)


@router.patch("")
async def update_me(body: MeUpdate, user: CurrentUser, session: SessionDep) -> Me:
    return await profile.update_me(session, user, body)


@router.get("/places")
async def my_places(user: CurrentUser, session: SessionDep) -> list[SavedPlaceOut]:
    """Home, work and other places you named."""
    return await saved_places.list_saved(session, user)


Label = Annotated[str, Path(min_length=1, max_length=40)]


@router.put("/places/{label}")
async def save_place(
    label: Label, body: SavedPlaceIn, user: CurrentUser, session: SessionDep
) -> SavedPlaceOut:
    return await saved_places.save(session, user, label, body.place_id)


@router.delete("/places/{label}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_place(label: Label, user: CurrentUser, session: SessionDep) -> Response:
    await saved_places.remove(session, user, label)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/agents")
async def my_agents(user: CurrentUser, session: SessionDep) -> AgentsOut:
    """AI assistants you connected and what they did lately."""
    return await agents.overview(session, user)


@router.delete("/agents", status_code=status.HTTP_204_NO_CONTENT)
async def disconnect_agent(client_id: str, user: CurrentUser, session: SessionDep) -> Response:
    """Cut an assistant off. It stops working at once, until you allow it again."""
    await agents.set_blocked(session, user, client_id, blocked=True)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.put("/agents", status_code=status.HTTP_204_NO_CONTENT)
async def allow_agent(client_id: str, user: CurrentUser, session: SessionDep) -> Response:
    """Let a disconnected assistant back in."""
    await agents.set_blocked(session, user, client_id, blocked=False)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/alerts")
async def my_alerts(user: CurrentUser, session: SessionDep) -> list[AlertOut]:
    return await notifications.list_alerts(session, user)


@router.post("/alerts/read", status_code=status.HTTP_204_NO_CONTENT)
async def mark_alerts_read(user: CurrentUser, session: SessionDep) -> Response:
    await notifications.mark_all_read(session, user)
    await session.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
