from functools import lru_cache
from typing import Annotated

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.clerk import ClerkClaims, ClerkVerifier, is_clerk_token
from app.core.config import get_settings
from app.core.errors import UnauthorizedError
from app.core.redis import get_redis
from app.core.security import decode_token
from app.db.session import get_session
from app.models import User
from app.services.geocoder import Geocoder, PhotonGeocoder
from app.services.otp import OtpStore, RedisOtpStore
from app.services.router import OsrmRouter, RouteProvider

SessionDep = Annotated[AsyncSession, Depends(get_session)]

_bearer = HTTPBearer(auto_error=False)


def get_otp_store() -> OtpStore:
    return RedisOtpStore(get_redis())


def get_geocoder() -> Geocoder | None:
    settings = get_settings()
    if settings.places_provider == "photon":
        return PhotonGeocoder(settings.photon_url, get_redis(), bbox=settings.photon_bbox)
    return None


GeocoderDep = Annotated[Geocoder | None, Depends(get_geocoder)]


def get_router() -> RouteProvider | None:
    settings = get_settings()
    if settings.routes_provider == "osrm":
        return OsrmRouter(settings.osrm_url, get_redis())
    return None


RouterDep = Annotated[RouteProvider | None, Depends(get_router)]


@lru_cache
def _clerk_verifier() -> ClerkVerifier | None:
    s = get_settings()
    if not s.clerk_issuer:
        return None
    return ClerkVerifier(s.clerk_issuer, s.clerk_authorized_parties or s.cors_origins)


def get_clerk_verifier() -> ClerkVerifier | None:
    return _clerk_verifier()


ClerkDep = Annotated[ClerkVerifier | None, Depends(get_clerk_verifier)]


async def _owner(session: AsyncSession, field: str, value: str | None) -> User | None:
    if not value:
        return None
    return await session.scalar(select(User).where(getattr(User, field) == value))


async def clerk_user(session: AsyncSession, claims: ClerkClaims) -> User:
    """Find or create the user for a Clerk id and keep profile claims in sync. A verified
    phone or email that belongs to an older OTP account (no Clerk id yet) links to it."""
    user = await session.scalar(select(User).where(User.clerk_user_id == claims.user_id))
    if user is None:
        for field, value in (("phone", claims.phone), ("email", claims.email)):
            owner = await _owner(session, field, value)
            if owner is not None and owner.clerk_user_id is None:
                user = owner
                user.clerk_user_id = claims.user_id
                break
    if user is None:
        user = User(clerk_user_id=claims.user_id, name=claims.name or "")
        session.add(user)
        await session.flush()
    if claims.name and user.name != claims.name:
        user.name = claims.name
    if claims.image and not user.avatar_custom and user.avatar_url != claims.image:
        user.avatar_url = claims.image
    for field, value in (("phone", claims.phone), ("email", claims.email)):
        if value and getattr(user, field) != value:
            owner = await _owner(session, field, value)
            if owner is None or owner.id == user.id:
                setattr(user, field, value)
    if session.dirty or session.new:
        await session.commit()
    return user


async def get_current_user(
    session: SessionDep,
    clerk: ClerkDep,
    creds: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)],
) -> User:
    if creds is None:
        raise UnauthorizedError("Missing bearer token.")
    token = creds.credentials
    if is_clerk_token(token):
        if clerk is None:
            raise UnauthorizedError("Clerk sign-in is not configured on this server.")
        return await clerk_user(session, clerk.verify(token))
    user = await session.get(User, decode_token(token, "access"))
    if user is None:
        raise UnauthorizedError("User no longer exists.")
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]
OtpDep = Annotated[OtpStore, Depends(get_otp_store)]


def is_prod() -> bool:
    return get_settings().env == "prod"
