from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import share
from app.api.v1 import auth, board, events, health, me, places, queries, requests, routes, trips
from app.core.config import get_settings
from app.core.errors import register_error_handlers
from app.core.logging import configure_logging
from app.mcp.server import build_mcp, mcp_app


def create_app() -> FastAPI:
    settings = get_settings()
    configure_logging(settings.log_level, settings.log_json)

    mcp = build_mcp() if settings.mcp_enabled else None

    @asynccontextmanager
    async def lifespan(_: FastAPI) -> AsyncIterator[None]:
        if mcp is None:
            yield
            return
        async with mcp.session_manager.run():
            yield

    app = FastAPI(title=settings.app_name, version="0.1.0", lifespan=lifespan)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    register_error_handlers(app)
    app.include_router(health.router)
    app.include_router(share.router)
    for router in (
        auth.router,
        me.router,
        places.router,
        trips.router,
        routes.router,
        requests.router,
        events.router,
        board.router,
        queries.router,
    ):
        app.include_router(router, prefix="/v1")
    if mcp is not None:
        app.mount("/", mcp_app(mcp))  # serves /mcp and its sign-in metadata; must come last
    return app


app = create_app()
