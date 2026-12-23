"""Print a pass for trying the MCP server on this machine (never works in production):
uv run python -m app.mcp.dev_token +919800000001 [yalla:read yalla:book ...]"""

import asyncio
import sys

from sqlalchemy import select

from app.core.security import create_agent_token
from app.db.session import SessionLocal
from app.mcp.auth import SCOPES
from app.models import User


async def main(phone: str, scopes: list[str]) -> None:
    async with SessionLocal() as session:
        user = await session.scalar(select(User).where(User.phone == phone))
    if user is None:
        raise SystemExit("No user with that phone number. Sign in once first.")
    print(create_agent_token(user.id, "local-test", scopes or SCOPES))


if __name__ == "__main__":
    asyncio.run(main(sys.argv[1], sys.argv[2:]))
