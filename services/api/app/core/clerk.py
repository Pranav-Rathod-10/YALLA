"""Verify Clerk session tokens (GAP-01, ADR 0009).

Clerk signs session tokens with RS256; the public keys are served at
`{issuer}/.well-known/jwks.json`. We check `iss`, `exp`, `nbf` and `azp` (the web origin).
Profile claims (`name`, `email`, `phone`, `image`) are optional: add them in the Clerk
dashboard under Sessions → Customize session token, so the API stays in sync without a
webhook or the Clerk secret key."""

from collections.abc import Callable
from dataclasses import dataclass
from typing import Any

import jwt

from app.core.errors import UnauthorizedError

KeyResolver = Callable[[str], Any]


@dataclass(frozen=True)
class ClerkClaims:
    user_id: str
    name: str | None = None
    email: str | None = None
    phone: str | None = None
    image: str | None = None


def jwks_resolver(issuer: str) -> KeyResolver:
    client = jwt.PyJWKClient(f"{issuer.rstrip('/')}/.well-known/jwks.json", cache_keys=True)
    return lambda token: client.get_signing_key_from_jwt(token).key


class ClerkVerifier:
    def __init__(
        self,
        issuer: str,
        authorized_parties: list[str],
        key_resolver: KeyResolver | None = None,
    ) -> None:
        self.issuer = issuer.rstrip("/")
        self.authorized_parties = authorized_parties
        self.key_resolver = key_resolver or jwks_resolver(self.issuer)

    def verify_agent(self, token: str, audience: str) -> dict[str, Any]:
        """Claims of an OAuth access token Clerk issued to an AI agent for `audience`.
        Needs "Include Audience" switched on in the Clerk dashboard."""
        if not is_agent_token(token):
            raise UnauthorizedError("Not an agent token.")
        try:
            claims: dict[str, Any] = jwt.decode(
                token,
                self.key_resolver(token),
                algorithms=["RS256"],
                issuer=self.issuer,
                audience=audience,
                options={"require": ["exp", "iss", "sub", "aud"]},
                leeway=5,
            )
        except (jwt.PyJWTError, ValueError) as exc:
            raise UnauthorizedError("Invalid or expired agent token.") from exc
        return claims

    def verify(self, token: str) -> ClerkClaims:
        try:
            claims = jwt.decode(
                token,
                self.key_resolver(token),
                algorithms=["RS256"],
                issuer=self.issuer,
                options={"require": ["exp", "nbf", "iss", "sub"]},
                leeway=5,
            )
        except (jwt.PyJWTError, ValueError) as exc:
            raise UnauthorizedError("Invalid or expired session.") from exc
        # AI agents hold OAuth access tokens signed with the same key. They carry limited
        # scopes, so only the MCP server may accept them, never the full API.
        if is_agent_token(token) or "client_id" in claims or "scope" in claims:
            raise UnauthorizedError("This token is for AI agents and does not work here.")
        azp = claims.get("azp")
        if azp and self.authorized_parties and azp not in self.authorized_parties:
            raise UnauthorizedError("Session was issued for another site.")
        if not claims.get("sub"):
            raise UnauthorizedError("Session has no user.")

        def text(key: str) -> str | None:
            value = claims.get(key)
            return str(value) if value else None

        return ClerkClaims(
            user_id=claims["sub"],
            name=text("name"),
            email=text("email"),
            phone=text("phone"),
            image=text("image"),
        )


def is_agent_token(token: str) -> bool:
    """Clerk marks OAuth access tokens `typ: at+jwt` (RFC 9068); sessions are `JWT`."""
    try:
        typ = str(jwt.get_unverified_header(token).get("typ", "")).lower()
    except jwt.PyJWTError:
        return False
    return typ.removeprefix("application/") == "at+jwt"


def is_clerk_token(token: str) -> bool:
    try:
        return jwt.get_unverified_header(token).get("alg") == "RS256"
    except jwt.PyJWTError:
        return False
