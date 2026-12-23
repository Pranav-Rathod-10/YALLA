from fastapi import APIRouter

from app.api.deps import CurrentUser, RouterDep, SessionDep
from app.schemas.route import RouteIn, RouteOut
from app.services import trips

router = APIRouter(prefix="/routes", tags=["routes"])


@router.post("/preview")
async def preview_route(
    body: RouteIn, _: CurrentUser, session: SessionDep, provider: RouterDep
) -> RouteOut:
    """The fastest road route through the checkpoints, shown while posting a trip."""
    return await trips.preview_route(session, provider, body)
