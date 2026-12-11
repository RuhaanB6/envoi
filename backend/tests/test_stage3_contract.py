"""Observable guarantees of the Stage 3 mailbox, with the production request dependency."""

from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
from time import monotonic, sleep

import pytest
from fastapi.testclient import TestClient
from psycopg.conninfo import make_conninfo

from app.config import settings
from app.delivery import deliver_due, sweep
from app.main import app
from test_mailbox import insert_letter, payload


@pytest.fixture
def mailbox(db, monkeypatch):
    schema = db.execute("SELECT current_schema()").fetchone()[0]
    # Every app session sees fixture rows. Challenge the app with a different DB default.
    dsn = make_conninfo(
        settings.database_url,
        application_name=schema,
        options=f"-csearch_path={schema} -cdefault_transaction_isolation=serializable "
                "-cstatement_timeout=12000",
    )
    monkeypatch.setattr(settings, "database_url", dsn)
    with TestClient(app, raise_server_exceptions=False) as http:
        yield http


def test_pool_selects_read_committed(mailbox):
    with app.state.pool.connection() as conn:
        assert conn.execute("SHOW default_transaction_isolation").fetchone() == ("serializable",)
        assert conn.execute("SHOW transaction_isolation").fetchone() == ("read committed",)


def test_create_and_edit_preserve_letter_text(mailbox, db, people):
    sender, recipient = people[:2]
    params = {"user_id": sender}
    subject = "O'Neil's 100% plan"
    body = 'First line: "tea"; second line below.\nBudget: 12% of €50.'
    response = mailbox.post(
        "/api/letters", params=params, json=payload(recipient, subject=subject, body=body),
    )
    assert response.status_code == 201, response.text
    letter = response.json()["id"]
    read_back = "SELECT subject, body FROM letters WHERE id = %s"
    assert db.execute(read_back, (letter,)).fetchone() == (subject, body)

    new_subject = "O'Neil's revised plan (50%)"
    new_body = "I'll bring both sizes (%s and ½)."
    response = mailbox.put(
        f"/api/letters/{letter}", params=params,
        json=payload(recipient, subject=new_subject, body=new_body),
    )
    assert response.status_code == 200, response.text
    report = mailbox.get("/api/report", params=params).json()
    assert [(row["id"], row["subject"], row["body"]) for row in report["letters"]] == [
        (letter, new_subject, new_body)
    ]
    assert db.execute(read_back, (letter,)).fetchone() == (new_subject, new_body)


def test_two_overlapping_send_requests_deliver_once(mailbox, db, people):
    sender, recipient = people[:2]
    letter = insert_letter(db, sender, recipient)
    with ThreadPoolExecutor(max_workers=2) as workers:
        with db.transaction():
            db.execute("SELECT id FROM letters WHERE id = %s FOR UPDATE", (letter,))
            sends = [
                workers.submit(mailbox.post, f"/api/letters/{letter}/send",
                               params={"user_id": sender})
                for _ in range(2)
            ]
            # Hold the draft until PostgreSQL confirms both independent requests are waiting.
            deadline = monotonic() + 8
            while monotonic() < deadline:
                db.execute("SELECT pg_stat_clear_snapshot()")
                blocked = db.execute(
                    "SELECT count(*) FROM pg_stat_activity WHERE application_name = "
                    "current_schema()::text AND cardinality(pg_blocking_pids(pid)) > 0"
                ).fetchone()[0]
                if blocked == 2:
                    break
                sleep(0.02)
            else:
                pytest.fail("Both Send requests must reach PostgreSQL before releasing the draft.")
        responses = [request.result(timeout=15) for request in sends]

    assert sorted(response.status_code for response in responses) == [200, 409]
    assert next(response.json() for response in responses if response.status_code == 200) == {
        "id": letter
    }
    delivered = mailbox.get("/api/report", params={"user_id": recipient}).json()
    assert delivered["received_count"] == 1
    assert [(row["id"], row["status"]) for row in delivered["letters"]] == [(letter, "delivered")]


def add_due_letter(db, people, pair):
    now = db.execute("SELECT statement_timestamp()").fetchone()[0]
    return insert_letter(
        db, *people[:2], mode="penpal", penpalship_id=pair, status="in_transit",
        send_at=now - timedelta(minutes=2), deliver_at=now - timedelta(minutes=1),
    )


def test_locked_arrival_does_not_delay_other_mail(mailbox, db, people, pair):
    first = add_due_letter(db, people, pair)
    second = add_due_letter(db, people, pair)
    params = {"user_id": people[1]}
    with db.transaction():
        db.execute("SELECT id FROM letters WHERE id = %s FOR UPDATE", (first,))
        report = mailbox.get("/api/report", params=params)
        assert report.status_code == 200, report.text
        assert [row["id"] for row in report.json()["letters"]] == [second]
    report = mailbox.get("/api/report", params=params).json()
    assert report["received_count"] == 2
    assert {row["id"] for row in report["letters"]} == {first, second}


def test_overlapping_delivery_sweeps_commit_disjoint_arrivals(mailbox, db, people, pair):
    # One full batch plus an additional arrival lets both workers do useful work.
    older_letters = [add_due_letter(db, people, pair) for _ in range(100)]
    newer_letter = add_due_letter(db, people, pair)
    delivered_rows = "SELECT id, delivered_at FROM letters WHERE status = 'delivered' ORDER BY id"
    pool = app.state.pool

    with pool.connection() as first_worker:
        # Hold the first batch open while another worker claims and commits its letter.
        assert sorted(deliver_due(first_worker)) == older_letters
        assert sweep(pool) == [newer_letter]
        committed = db.execute(delivered_rows).fetchall()
        assert [letter_id for letter_id, _ in committed] == [newer_letter]

    delivered = db.execute(delivered_rows).fetchall()
    assert [letter_id for letter_id, _ in delivered] == [*older_letters, newer_letter]
    assert all(delivered_at is not None for _, delivered_at in delivered)
    assert delivered[-1] == committed[0]
    assert sweep(pool) == []
    assert db.execute(delivered_rows).fetchall() == delivered


def test_failed_write_rolls_back_request_and_pool_recovers(mailbox, db, people, pair):
    letter = add_due_letter(db, people, pair)
    sender = people[0]
    # A self-addressed draft violates the database rule after request catch-up runs.
    rejected = mailbox.post("/api/letters", params={"user_id": sender}, json=payload(sender))
    assert rejected.status_code == 422, rejected.text
    assert db.execute("SELECT id, status, delivered_at FROM letters").fetchall() == [
        (letter, "in_transit", None)
    ]
    report = mailbox.get("/api/report", params={"user_id": people[1]}).json()
    assert [(row["id"], row["status"]) for row in report["letters"]] == [(letter, "delivered")]
