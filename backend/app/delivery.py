"""Deliver due letters using database time; multiple workers safely skip locks."""

import asyncio
import logging

from app.queries import DELIVER_DUE_LETTERS

logger = logging.getLogger(__name__)


def deliver_due(conn):
    return [row[0] for row in conn.execute(DELIVER_DUE_LETTERS).fetchall()]


def sweep(pool):
    with pool.connection() as conn:
        return deliver_due(conn)


async def delivery_loop(pool, interval=2):
    while True:
        try:
            await asyncio.to_thread(sweep, pool)
        except Exception:
            logger.exception("Delivery sweep failed; will retry")
        await asyncio.sleep(interval)
