import uuid
from datetime import UTC, datetime, timedelta
from typing import Any, Literal

import jwt

from app.core.config import get_settings
from app.core.errors import UnauthorizedError

TokenType = Literal["access", "refresh"]
ALGORITHM = "HS256"


def create_token(user_id: uuid.UUID, kind: TokenType) -> str:
    s = get_settings()
    ttl = (
        timedelta(minutes=s.access_token_minutes)
        if kind == "access"
        else timedelta(days=s.refresh_token_days)
    )
    now = datetime.now(UTC)
    claims = {
        "sub": str(user_id),
        "typ": kind,
        "iat": now,
        "exp": now + ttl,
        "jti": uuid.uuid4().hex,
    }
    return jwt.encode(claims, s.jwt_secret.get_secret_value(), algorithm=ALGORITHM)


def create_agent_token(user_id: uuid.UUID, client_id: str, scopes: list[str]) -> str:
    """A pass for trying the MCP server on this machine. Never accepted in production."""
    now = datetime.now(UTC)
    claims = {
        "sub": str(user_id),
        "typ": "agent",
        "client_id": client_id,
        "scope": " ".join(scopes),
        "iat": now,
        "exp": now + timedelta(days=1),
    }
    secret = get_settings().jwt_secret.get_secret_value()
    return jwt.encode(claims, secret, algorithm=ALGORITHM)


def decode_agent_token(token: str) -> dict[str, Any]:
    s = get_settings()
    if s.env == "prod":
        raise UnauthorizedError("Local agent passes are off in production.")
    try:
        claims: dict[str, Any] = jwt.decode(
            token, s.jwt_secret.get_secret_value(), algorithms=[ALGORITHM]
        )
    except jwt.PyJWTError as exc:
        raise UnauthorizedError("Invalid or expired agent token.") from exc
    if claims.get("typ") != "agent":
        raise UnauthorizedError("Wrong token type.")
    return claims


def decode_token(token: str, expected: TokenType) -> uuid.UUID:
    try:
        claims = jwt.decode(
            token, get_settings().jwt_secret.get_secret_value(), algorithms=[ALGORITHM]
        )
    except jwt.PyJWTError as exc:
        raise UnauthorizedError("Invalid or expired token.") from exc
    if claims.get("typ") != expected:
        raise UnauthorizedError("Wrong token type.")
    return uuid.UUID(claims["sub"])
