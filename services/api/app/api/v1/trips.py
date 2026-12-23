import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, Response, status

from app.api.deps import CurrentUser, RouterDep, SessionDep
from app.schemas.trip import CohostIn, TripCreate, TripDetail, TripOut, TripUpdate
from app.schemas.trip_filters import TripFilters, trip_filters
from app.services import trips

router = APIRouter(prefix="/trips", tags=["trips"])


@router.get("")
async def list_trips(
    session: SessionDep,
    user: CurrentUser,
    filters: Annotated[TripFilters, Depends(trip_filters)],
) -> list[TripOut]:
    return await trips.list_trips(session, filters, user)


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_trip(
    body: TripCreate, user: CurrentUser, session: SessionDep, provider: RouterDep
) -> TripOut:
    return await trips.create_trip(session, user, body, provider)


@router.get("/{trip_id}")
async def get_trip(trip_id: uuid.UUID, session: SessionDep, user: CurrentUser) -> TripDetail:
    return await trips.get_trip(session, trip_id, user)


@router.patch("/{trip_id}")
async def update_trip(
    trip_id: uuid.UUID,
    body: TripUpdate,
    user: CurrentUser,
    session: SessionDep,
    provider: RouterDep,
) -> TripOut:
    return await trips.update_trip(session, user, trip_id, body, provider)


@router.delete("/{trip_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_trip(trip_id: uuid.UUID, user: CurrentUser, session: SessionDep) -> Response:
    await trips.delete_trip(session, user, trip_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/{trip_id}/start")
async def start_trip(trip_id: uuid.UUID, user: CurrentUser, session: SessionDep) -> TripDetail:
    """Host or co-host: the cab is moving. The arrival time stops shifting."""
    return await trips.start_trip(session, user, trip_id)


@router.put("/{trip_id}/save", status_code=status.HTTP_204_NO_CONTENT)
async def save_trip(trip_id: uuid.UUID, user: CurrentUser, session: SessionDep) -> Response:
    await trips.set_saved(session, user, trip_id, saved=True)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.delete("/{trip_id}/save", status_code=status.HTTP_204_NO_CONTENT)
async def unsave_trip(trip_id: uuid.UUID, user: CurrentUser, session: SessionDep) -> Response:
    await trips.set_saved(session, user, trip_id, saved=False)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.put("/{trip_id}/cohost")
async def set_cohost(
    trip_id: uuid.UUID, body: CohostIn, user: CurrentUser, session: SessionDep
) -> TripDetail:
    """Host makes a traveller co-host: they may accept and decline, not edit or delete."""
    return await trips.set_cohost(session, user, trip_id, body.user_id)


@router.delete("/{trip_id}/cohost")
async def remove_cohost(trip_id: uuid.UUID, user: CurrentUser, session: SessionDep) -> TripDetail:
    return await trips.set_cohost(session, user, trip_id, None)


@router.put("/{trip_id}/mute", status_code=status.HTTP_204_NO_CONTENT)
async def mute_trip(trip_id: uuid.UUID, user: CurrentUser, session: SessionDep) -> Response:
    await trips.set_muted(session, user, trip_id, muted=True)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.delete("/{trip_id}/mute", status_code=status.HTTP_204_NO_CONTENT)
async def unmute_trip(trip_id: uuid.UUID, user: CurrentUser, session: SessionDep) -> Response:
    await trips.set_muted(session, user, trip_id, muted=False)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
