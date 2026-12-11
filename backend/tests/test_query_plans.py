"""Run with pytest -qs tests/test_query_plans.py to see the observed index paths.

All data lives in the existing disposable test schema. Leave planner choices
enabled: a selective lookup should do substantially less work than a full scan.
"""

from datetime import date
from pathlib import Path

import pytest
from psycopg import sql

from app import queries


def inspect_plan(db, statement, params, relation):
    explain = sql.SQL("EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) {}").format(sql.SQL(statement))
    plan = db.execute(explain, params).fetchone()[0][0]["Plan"]
    nodes = [plan]
    scans = []
    indexes = []
    while nodes:
        node = nodes.pop()
        nodes.extend(node.get("Plans", []))
        if "Index Name" in node:
            indexes.append(node["Index Name"])
        if node.get("Relation Name") == relation and "Scan" in node["Node Type"]:
            scans.append(node)

    assert scans, plan
    # Count rows returned or rejected by scans of this relation, across all loops.
    examined = sum(
        node["Actual Loops"] * (
            node["Actual Rows"] + node.get("Rows Removed by Filter", 0)
            + node.get("Rows Removed by Index Recheck", 0)
        )
        for node in scans
    )
    print(f"{relation}: {examined} rows examined; indexes: {', '.join(sorted(set(indexes)))}")
    return examined


@pytest.fixture
def directory(db):
    db.execute("""
        INSERT INTO users(username, email, display_name)
        SELECT 'user' || n, n || '@example.test', 'User ' || n
        FROM generate_series(1, 2048) n
    """)
    db.execute("ANALYZE users")


def test_filtered_report_uses_selective_mailbox_paths(db, directory):
    # Eight outgoing and eight incoming letters per user across two months.
    db.execute("""
        INSERT INTO letters(sender_id, recipient_id, subject, body, mode, status,
                            created_at, send_at, deliver_at, delivered_at)
        SELECT id, 1 + id % 2048, 'Postcard', 'Wish you were here', 'direct', 'delivered',
               sent, sent, sent, sent
        FROM users CROSS JOIN (
            SELECT '2026-10-31 12:00Z'::timestamptz + n * interval '1 day' AS sent
            FROM generate_series(0, 7) n
        ) dates
    """)
    db.execute("ANALYZE letters")
    user = 1024
    day = date(2026, 11, 1)
    params = (user, user, user, user, None, None, None, None, None,
              "delivered", "delivered", day, day, day, day)
    row = db.execute(queries.MAILBOX_REPORT, params).fetchone()
    assert (row[0], row[2], row[3]) == (2, 1, 1)
    assert inspect_plan(db, queries.MAILBOX_REPORT, params, "letters") < 128


def test_picker_finds_active_pairs_in_both_directions_selectively(db, directory):
    db.execute("""
        INSERT INTO penpalships(user_a_id, user_b_id, status)
        SELECT id, id + gap, CASE WHEN gap = 5 THEN 'ended' ELSE 'active' END
        FROM users CROSS JOIN generate_series(1, 5) gap
        WHERE id + gap <= 2048
    """)
    db.execute("ANALYZE penpalships")
    user = 1024
    params = (user, user, user)
    rows = db.execute(queries.ACTIVE_PENPALSHIPS, params).fetchall()
    assert sorted(row[1] for row in rows) == [user + d for d in (-4, -3, -2, -1, 1, 2, 3, 4)]
    assert inspect_plan(db, queries.ACTIVE_PENPALSHIPS, params, "penpalships") < 128


def test_picker_index_migration_rolls_back_and_reapplies_without_data_loss(db, people, pair):
    migrations = Path(__file__).resolve().parents[1] / "migrations"
    migration = migrations / "003_active_penpalship_index.sql"
    rollback = migrations / "003_active_penpalship_index.rollback.sql"
    indexed_table = """
        SELECT indexname, indexdef FROM pg_indexes
        WHERE schemaname = current_schema() AND tablename = 'penpalships'
    """
    pairs = "SELECT id, user_a_id, user_b_id, status FROM penpalships ORDER BY id"
    db.execute(
        "INSERT INTO penpalships(user_a_id, user_b_id, status) VALUES (%s, %s, 'ended')",
        (people[1], people[2]),
    )
    expected_pairs = db.execute(pairs).fetchall()
    assert expected_pairs[0] == (pair, people[0], people[1], "active")
    before = set(db.execute(indexed_table).fetchall())

    with db.transaction():
        db.execute(rollback.read_text())
    after_rollback = set(db.execute(indexed_table).fetchall())
    assert after_rollback < before
    assert len(before - after_rollback) == 1
    assert db.execute(pairs).fetchall() == expected_pairs

    with db.transaction():
        db.execute(migration.read_text())
    assert set(db.execute(indexed_table).fetchall()) == before
    assert db.execute(pairs).fetchall() == expected_pairs


def test_worker_limits_its_scan_to_the_small_arrival_queue(db, people, pair):
    sender, recipient = people[:2]
    db.execute("""
        INSERT INTO letters(sender_id, recipient_id, subject, body, mode, status)
        SELECT %s, %s, 'Unsent', 'Still a draft', 'direct', 'draft'
        FROM generate_series(1, 12000)
    """, (sender, recipient))
    db.execute("""
        INSERT INTO letters(sender_id, recipient_id, penpalship_id, subject, body,
                            mode, status, send_at, deliver_at)
        SELECT %s, %s, %s, 'Pen-pal letter', 'On its way', 'penpal', 'in_transit',
               now() - interval '2 days', now() + n * interval '1 day'
        FROM generate_series(-1, 1, 2) n
    """, (sender, recipient, pair))
    db.execute("ANALYZE letters")
    # EXPLAIN ANALYZE executes the UPDATE in this disposable schema.
    assert inspect_plan(db, queries.DELIVER_DUE_LETTERS, (), "letters") < 128
    assert db.execute("""
        SELECT status FROM letters WHERE mode = 'penpal' ORDER BY deliver_at
    """).fetchall() == [("delivered",), ("in_transit",)]
