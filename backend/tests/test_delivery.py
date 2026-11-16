from datetime import timedelta
from pathlib import Path
import asyncio

import psycopg
import pytest
from psycopg_pool import ConnectionPool

from app.config import settings
from app.delivery import deliver_due, delivery_loop
from test_mailbox import insert_letter


def test_send_penpal_sets_future_arrival_and_hides_from_recipient(client, db, people, pair):
    sender, recipient = people[:2]
    letter = insert_letter(db, sender, recipient, mode="penpal", penpalship_id=pair)
    before = db.execute("SELECT clock_timestamp()").fetchone()[0]
    response = client.post(f"/api/letters/{letter}/send", params={"user_id": sender})
    assert response.status_code == 200
    row = db.execute("SELECT status,send_at,deliver_at,delivered_at FROM letters WHERE id=%s",
                     (letter,)).fetchone()
    assert row[0] == "in_transit"
    assert row[1] >= before
    assert row[2] - row[1] == timedelta(seconds=settings.penpal_delivery_seconds)
    assert row[3] is None
    assert client.get("/api/letters", params={"user_id": recipient}).json() == []
    assert client.post(f"/api/letters/{letter}/send",
                       params={"user_id": sender}).status_code == 409
    assert client.delete(f"/api/letters/{letter}",
                         params={"user_id": sender}).status_code == 409


def test_due_delivery_catches_up_once_and_keeps_content(db, people):
    now = db.execute("SELECT clock_timestamp()").fetchone()[0]
    due = insert_letter(db, *people[:2], status="in_transit",
                        send_at=now-timedelta(days=3), deliver_at=now-timedelta(days=2))
    future = insert_letter(db, *people[:2], status="in_transit",
                           send_at=now, deliver_at=now+timedelta(days=1))
    assert deliver_due(db) == [due]
    row = db.execute("SELECT status,delivered_at,body,deliver_at FROM letters WHERE id=%s",
                     (due,)).fetchone()
    assert row[0] == "delivered"
    assert row[1] >= now
    assert row[2] == "one two"
    assert row[3] == now-timedelta(days=2)
    assert deliver_due(db) == []
    status = db.execute("SELECT status FROM letters WHERE id=%s", (future,)).fetchone()[0]
    assert status == "in_transit"


@pytest.mark.parametrize("change", [
    "body='tampered',status='delivered',delivered_at=clock_timestamp()",
    "recipient_id=sender_id,status='delivered',delivered_at=clock_timestamp()",
    "status='draft'",
    "deliver_at=clock_timestamp()+interval '1 day'",
])
def test_delivery_cannot_change_locked_content_or_schedule(db, people, change):
    now = db.execute("SELECT clock_timestamp()").fetchone()[0]
    letter = insert_letter(db, *people[:2], status="in_transit",
                           send_at=now-timedelta(hours=2), deliver_at=now-timedelta(hours=1))
    # Fixed test-only SQL expressions; no application input is interpolated.
    with pytest.raises(psycopg.errors.CheckViolation):
        db.execute("UPDATE letters SET " + change + " WHERE id=%s", (letter,))


def test_cannot_deliver_before_expected_arrival(db, people):
    now = db.execute("SELECT clock_timestamp()").fetchone()[0]
    letter = insert_letter(db, *people[:2], status="in_transit", send_at=now,
                           deliver_at=now+timedelta(days=1))
    with pytest.raises(psycopg.errors.CheckViolation):
        db.execute("UPDATE letters SET status='delivered',delivered_at=clock_timestamp() "
                   "WHERE id=%s", (letter,))


def test_mailbox_request_catches_up_overdue_letters(client, db, people):
    now = db.execute("SELECT clock_timestamp()").fetchone()[0]
    letter = insert_letter(db, *people[:2], status="in_transit",
                           send_at=now-timedelta(days=3), deliver_at=now-timedelta(days=2))
    report = client.get("/api/report", params={"user_id": people[1]}).json()
    assert [row["id"] for row in report["letters"]] == [letter]
    assert report["received_count"] == 1
    assert report["letters"][0]["status"] == "delivered"


def test_delivery_worker_runs_without_mailbox_requests(db, people):
    now = db.execute("SELECT clock_timestamp()").fetchone()[0]
    letter = insert_letter(db, *people[:2], status="in_transit",
                           send_at=now-timedelta(hours=1), deliver_at=now-timedelta(seconds=1))
    schema = db.execute("SELECT current_schema()").fetchone()[0]
    with ConnectionPool(settings.database_url, min_size=1, max_size=1,
                        kwargs={"options": "-csearch_path=" + schema}) as pool:
        async def check_worker():
            task = asyncio.create_task(delivery_loop(pool, interval=0.01))
            try:
                for _ in range(100):
                    await asyncio.sleep(0.01)
                    status = db.execute("SELECT status FROM letters WHERE id=%s",
                                        (letter,)).fetchone()[0]
                    if status == "delivered":
                        return
                pytest.fail("Worker did not deliver the due letter")
            finally:
                task.cancel()
                try:
                    await task
                except asyncio.CancelledError:
                    pass
        asyncio.run(check_worker())


def test_delivery_migration_round_trip(db):
    migrations = Path(__file__).parents[1] / "migrations"
    db.execute((migrations / "002_delivery_times.rollback.sql").read_text())
    db.execute((migrations / "002_delivery_times.sql").read_text())
    assert deliver_due(db) == []
