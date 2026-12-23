"""Who is calling: checks the pass (OAuth access token) an AI assistant sends (YAL-071)."""

import uuid

from mcp.server.auth.provider import AccessToken

from app.api.deps import clerk_user, get_clerk_verifier
from app.core.clerk import ClerkClaims, is_clerk_token
from app.core.config import get_settings
from app.core.errors import UnauthorizedError
from app.core.security import decode_agent_token
from app.db.session import SessionLocal
from app.models import User
from app.services import agents

READ, BOOK, CHAT, HOST, PROFILE = (
    "yalla:read",
    "yalla:book",
    "yalla:chat",
    "yalla:host",
    "yalla:profile",
)
SCOPES = [READ, BOOK, CHAT, HOST, PROFILE]


def public_url() -> str:
    return get_settings().mcp_url or "http://localhost:8000/mcp"


class YallaTokenVerifier:
    async def verify_token(self, token: str) -> AccessToken | None:
        try:
            async with SessionLocal() as session:
                if is_clerk_token(token):
                    clerk = get_clerk_verifier()
                    if clerk is None:
                        return None
                    claims = clerk.verify_agent(token, public_url())
                    user = await clerk_user(session, ClerkClaims(user_id=claims["sub"]))
                else:
                    claims = decode_agent_token(token)
                    found = await session.get(User, uuid.UUID(claims["sub"]))
                    if found is None:
                        return None
                    user = found
                raw = claims.get("scope") or claims.get("scp") or ""
                granted = raw.split() if isinstance(raw, str) else list(raw)
                scopes = [s for s in granted if s in SCOPES]
                client_id = str(claims.get("client_id") or claims.get("azp") or "unknown")[:300]
                if not await agents.connect(session, user, client_id, scopes):
                    return None
        except UnauthorizedError:
            return None
        return AccessToken(
            token=token,
            client_id=client_id,
            scopes=scopes,
            expires_at=claims["exp"],
            resource=public_url(),
            subject=str(user.id),
        )
