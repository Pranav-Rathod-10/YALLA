from typing import Annotated

from fastapi import APIRouter, Query

from app.api.deps import CurrentUser, GeocoderDep, SessionDep
from app.schemas.place import PlaceOut
from app.schemas.trip_filters import LAT_LNG
from app.services.geo import LatLng
from app.services.places import search_places
from app.services.trips import load_place

router = APIRouter(prefix="/places", tags=["places"])


@router.get("/search")
async def search(
    session: SessionDep,
    user: CurrentUser,
    geocoder: GeocoderDep,
    q: Annotated[str, Query(max_length=80)] = "",
    near: Annotated[
        str | None,
        Query(pattern=LAT_LNG, description="'lat,lng' to rank by distance; default: home place"),
    ] = None,
) -> list[PlaceOut]:
    where = LatLng.parse(near) if near else None
    if where is None and user.home_place_id:
        home = await load_place(session, user.home_place_id)
        where = LatLng(home.lat, home.lng)
    return await search_places(session, q, where, geocoder)
