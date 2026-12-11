# Envoi Stage 3 recording guide

Record a 5–10 minute demo. Include the source link for the revision shown and
the application URL if available.

## Before recording

Follow the [local setup](../README.md#run-locally) through migration, seed, and
startup. Open the application and the four code locations listed below. From
`backend/`, capture the current test results and plans:

```bash
.venv/bin/python -m pytest -q tests/test_stage3_contract.py
.venv/bin/python -m pytest -qs tests/test_query_plans.py
```

The [captured PostgreSQL 17.6 plans](STAGE3-PLANS.json) show all three queries
from the verified run at `360f1f6`. The mailbox report examined two letter
rows, the picker examined nine pen-palship rows, and the sweep examined two
letter rows to deliver one due letter.

Use a disposable draft for the UI walkthrough. The plan tests populate
disposable schemas with larger fixtures and run the application queries.
`EXPLAIN ANALYZE` executes its statement, so the plan test for the delivery
update belongs in a disposable schema.

| Time | Show and explain |
| --- | --- |
| 0:00–1:15 | Select a demo identity. Save a direct draft with subject `O'Neil's note` and body `I'm 100% ready.` Show the stored punctuation and change in the mailbox count. Delete the draft and show the count return to its starting value. |
| 1:15–2:30 | Show `CREATE_LETTER` in `backend/app/queries.py` and its separate tuple of values in `backend/app/routers/mailbox.py`. Show how the report binds the identity and its typed filters the same way. |
| 2:30–5:00 | Show the exact query or constraint served by each index. Open the representative plan output and point out the paths PostgreSQL chose, the observed scan work, and the filters that make those paths selective. |
| 5:00–7:00 | Show the pool configuration in `backend/app/db.py`, the Send predicates, and the due-delivery query. Walk through the concurrent Send and delivery tests and show their current results. |
| 7:00–8:00 | Open the README's AI Usage section. Name the tools and tasks they assisted with. Show code or outputs you personally checked, how you checked them, and what you changed or would correct. |

## Parameter binding

The placeholders are outside SQL quotes. Psycopg sends the SQL template and
its values separately, keeping punctuation and other characters in the letter
text as data. Pydantic validates types and allowed mode and status values.
The driver binds those values after validation. Query structure, names, and
ordering come from application code. Psycopg binds values on every execution,
including the first. It may also prepare repeated statements for reuse.

## Indexes and their queries

| Index | Code to show | Why the key order or predicate helps |
| --- | --- | --- |
| `letters_sender_report_idx` | `MAILBOX_REPORT` in `backend/app/queries.py` and the visible-mode and visible-status queries in `options()` | Outgoing searches start at `sender_id`. Equality on `status` in a filtered report also lets a creation-date range use the next key. |
| `letters_recipient_report_idx` | The incoming branch of those same queries | Incoming searches fix the recipient and require `status = 'delivered'`. The report can also bound the creation date. |
| `letters_penpalship_idx` | Migration 001's `EXISTS (SELECT 1 FROM letters WHERE penpalship_id = OLD.id)` in `canonicalize_penpalship()` | A pair update can find an existing dependent letter by pair ID. The foreign-key check for a pair deletion can use the same lookup. |
| `unique_participants` and `penpalships_user_b_active_idx` | `ACTIVE_PENPALSHIPS`, used by `options()`, tests the same user against both participant columns. | The unique pair index starts with `user_a_id` and enforces uniqueness. The partial index covers `user_b_id` for the active-only picker. |
| `letters_due_delivery_idx` | `DELIVER_DUE_LETTERS` in `backend/app/queries.py` | The partial index contains only in-transit rows. The `deliver_at, id` keys support the time cutoff and batch order. |
| Primary-key and user uniqueness indexes | Report joins to `users.id`, letter mutations by `letters.id`, and migration 001's `UNIQUE` username and email constraints | Primary keys resolve one identified row. Unique indexes enforce the corresponding constraints. |

PostgreSQL may choose a sequential scan for a tiny seed table. Explain the
observed plan using the fixture size and selectivity, since a larger plan and
the live demo can make different choices. To show the pair-reference lookup on
the demo database, use any existing pen-palship ID in place of `1`:

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT EXISTS (SELECT 1 FROM letters WHERE penpalship_id = 1);
```

## Transactions and isolation

At Read Committed, each statement sees a snapshot of rows committed before
that statement starts, along with its transaction's own changes. The report
computes its counts, average, and listed rows in one statement, so those results
share the same snapshot. Later requests can see newly committed deliveries.
The pooled connection commits or rolls back the request, and its function-scoped
dependency completes before a success response is sent.

Show a Send request that finds a draft by ID and sender and updates it only
while its status is `draft`. A second concurrent Send waits for the row lock.
After the first commits, PostgreSQL rechecks the UPDATE predicate against the
new row. The status condition fails, and the API returns 409. Two ordinary
edits of an existing draft can both succeed, with the last write taking effect.
One statement gives the report a consistent snapshot, and the guarded writes
and row locks protect delivery state. That makes Read Committed sufficient for
these operations.

Show the worker taking row locks inside its due-batch selection with
`FOR UPDATE SKIP LOCKED`. Independent sweeps can work on different eligible
rows while an earlier transaction holds locks. Each update records the delivery
status and actual receipt time together. After a rollback, a later sweep can
claim the eligible row again.

## References for the walkthrough

- [Psycopg parameter binding](https://www.psycopg.org/psycopg3/docs/basic/params.html)
- [Psycopg prepared statements](https://www.psycopg.org/psycopg3/docs/advanced/prepare.html)
- [Psycopg transaction contexts and savepoints](https://www.psycopg.org/psycopg3/docs/basic/transactions.html)
- [PostgreSQL 17 transaction isolation](https://www.postgresql.org/docs/17/transaction-iso.html)
- [PostgreSQL 17 row locking and SKIP LOCKED](https://www.postgresql.org/docs/17/sql-select.html#SQL-FOR-UPDATE-SHARE)
- [PostgreSQL 17 multicolumn indexes](https://www.postgresql.org/docs/17/indexes-multicolumn.html)
- [PostgreSQL 17 partial indexes](https://www.postgresql.org/docs/17/indexes-partial.html)
- [PostgreSQL 17 EXPLAIN](https://www.postgresql.org/docs/17/using-explain.html)
