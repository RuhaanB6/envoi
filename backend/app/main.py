"""
FastAPI application entrypoint.

The lifespan context opens the psycopg ConnectionPool once when the app
starts and closes it cleanly when the app shuts down, so every request
during the app's lifetime reuses pooled connections instead of opening a
new one each time.
"""

import asyncio
from contextlib import asynccontextmanager, suppress

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.db import create_pool
from app.delivery import delivery_loop
from app.routers import health, mailbox


@asynccontextmanager
async def lifespan(app: FastAPI):
    pool = create_pool()
    app.state.pool = pool
    pool.open()
    pool.wait()
    worker = asyncio.create_task(delivery_loop(pool)) if settings.delivery_worker_enabled else None
    try:
        yield
    finally:
        if worker is not None:
            worker.cancel()
            with suppress(asyncio.CancelledError):
                await worker
        pool.close()


app = FastAPI(title="CS348 Project API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router, prefix="/api", tags=["health"])

app.include_router(mailbox.router, prefix="/api", tags=["mailbox"])
