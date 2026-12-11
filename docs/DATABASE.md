# Envoi database and SQL

The November 11, 2026 scope replaces the older eight-table product plan.

## Schema

All primary keys are generated `bigint` identities. All application timestamps
are `timestamptz`.

| Table | Columns |
|---|---|
| `users` | `id`, unique nonempty `username`, unique nonempty `email`, nonempty `display_name`, `created_at` |
| `penpalships` | `id`, `user_a_id`, `user_b_id`, `status` (`active`/`ended`), `created_at` |
| `letters` | `id`, `sender_id`, `recipient_id`, nullable `penpalship_id`, nonempty `subject`, nonblank `body`, `mode`, `status`, `created_at`, `updated_at`, nullable `send_at`, `deliver_at`, `delivered_at` |

```mermaid
erDiagram
    users ||--o{ letters : sends
    users ||--o{ letters : receives
    users ||--o{ penpalships : participant_a
    users ||--o{ penpalships : participant_b
    penpalships o|--o{ letters : associates
```

`sender_id` and `recipient_id` are NOT NULL foreign keys, so every letter has
exactly one existing sender and recipient. They must differ. Pen-palship IDs
also reference an existing row. Default foreign-key deletion behavior preserves
referenced users and pairs; letter deletion never deletes its users or pair.

The `canonicalize_penpalship_row` trigger swaps reversed IDs before insertion or
update. `CHECK(user_a_id < user_b_id)` rejects self-pairs, and the unique pair
constraint prevents reversed duplicates. Once letters reference a pair, its
participants cannot be changed.

A letter is `direct` with a NULL pen-palship, or `penpal` with a non-NULL one.
`guard_letter_row` checks that sender/recipient are exactly that pair's two users,
in either direction. It takes a shared row lock while checking membership, so
participant changes cannot invalidate a concurrent letter write.

Migration 002 permits only a due in-transit -> delivered transition, preserving
all fields except status and actual receipt time. The trigger sets updated_at.
Sent content stays locked. Direct Send delivers immediately. Pen-pal Send sets
send_at to the PostgreSQL statement timestamp and deliver_at 60 seconds later
(configurable). A worker sweeps up to 100 due rows every two seconds using
FOR UPDATE SKIP LOCKED. Mailbox reads also settle due arrivals. Actual receipt
time is recorded when processed, including catch-up after downtime.

## Queries and transactions

- `backend/app/queries.py`: parameterized mailbox report, active pen-pal picker,
  draft CRUD, Send, and due-delivery sweep. The route passes request values as
  a separate parameter tuple. Psycopg binds those values on the server, including
  calls made before it chooses to prepare a named statement for reuse.
- `backend/app/routers/mailbox.py`: SELECTs for users/options, validated filter
  parameters, current demo identity, and 404/409/422 error handling.
- `backend/migrations/001_stage_two.sql`: schema, triggers, and SQL word-count
  function. Every object is removed by its rollback pair.
- `backend/seed.sql`: repeatable fixture INSERTs; values are synthetic examples.

Writes set the sender from `user_id`; request bodies cannot supply sender/status.
UPDATE/DELETE include `id`, `sender_id`, and `status = 'draft'` in the SQL WHERE
clause. Another identity receives 404; an owned non-draft receives 409. Constraint
failures receive 422 after rolling back the statement transaction. These checks
scope the demo workflow; they do not authenticate the person selecting an ID.

Psycopg configures each pooled connection for Read Committed. Each statement
sees a fresh snapshot plus its own transaction's changes. The function-scoped
FastAPI connection dependency commits before the response is sent or rolls
back on an error. Identity lookup and mailbox catch-up start the request
transaction. The explicit write blocks run as savepoints inside it.

Send checks `id`, `sender_id`, and `status = 'draft'` in one UPDATE. A competing
Send waits on the first transaction's row lock and rechecks the draft predicate
after that transaction commits. The second Send affects zero rows and returns
409 for the sender. Concurrent edits of a still-draft row can both succeed, with
the later edit taking effect. The delivery sweep uses `FOR UPDATE SKIP LOCKED`
to claim up to 100 eligible rows. Two sweep transactions can process disjoint
batches, and a later sweep can retry rows released by a rollback.

## Word count and report

`letter_word_count(body)` is a PostgreSQL SQL function. It trims leading/trailing
whitespace and splits on one or more whitespace characters. Blank/NULL input
returns zero; hyphenated words count as one token. Blank persisted bodies are
separately prohibited by the table constraint.

```sql
SELECT letter_word_count(E' one  two\nthree\t '); -- 3
```

The report CTE selects all outgoing rows and delivered incoming rows, then
applies optional correspondent/mode/status/date filters. A correspondent can be
either the sender or recipient. UTC creation-date ranges include the first day
and use an exclusive midnight after the last day. Invalid reversed ranges return
422. Results sort by newest creation timestamp, then ID.

A single statement calculates `COUNT(*)`, `AVG(word_count)` rounded to one decimal,
`COUNT(*) FILTER (WHERE is_sent)`, and the received count. `jsonb_agg` returns the
same matching rows. Two many-to-one joins resolve user names: no recipients or
tags junction can duplicate a letter. Count and table contents share a PostgreSQL
statement snapshot. Empty results use zero counts/average and an empty array.

## Database-populated UI

`/users` selects identities from `users`. `/options` selects all other users as
recipients/correspondents, the current user's active pairs, and DISTINCT modes
and statuses from that user's letters. The frontend supplies only display labels
and the generic “All” options. The compose form's two mode choices are fixed
schema values; report mode/status options are query results.

Mutations invalidate report/options caches for every identity; active queries
poll every 3 seconds. Filter values are part of report query keys. Switching
identity resets local form/filter state and uses that identity's query keys.

## Indexes

| Index or constraint | Query and purpose |
| --- | --- |
| `letters_sender_report_idx (sender_id, status, created_at)` | The outgoing branch of `MAILBOX_REPORT` and the visible mode and status lookups in `options()`. The report can use the date key after equality on sender and status. |
| `letters_recipient_report_idx (recipient_id, status, created_at)` | The incoming mailbox and options branches. The recipient and the fixed `delivered` status narrow the scan before the report's date range. |
| `letters_penpalship_idx (penpalship_id)` | The `EXISTS` query in `canonicalize_penpalship()` checks whether a pair's participants can change. The same key supports the foreign-key check when deleting a pair. |
| `unique_participants (user_a_id, user_b_id)` | Enforces one row per canonical pair. Its first key also supports `ACTIVE_PENPALSHIPS` in `/api/options`. |
| `penpalships_user_b_active_idx (user_b_id) WHERE status = 'active'` | Supports the second participant branch of `ACTIVE_PENPALSHIPS`. The query's fixed active predicate permits the planner to use this smaller index. Migration 003's rollback drops this index alone. |
| `letters_due_delivery_idx (deliver_at, id) WHERE status = 'in_transit'` | Supports the cutoff and batch order in `DELIVER_DUE_LETTERS` while indexing only queued rows. |
| Primary-key and user uniqueness indexes | Report joins resolve users by ID. Guarded mutations and membership checks locate rows by ID. The username and email indexes enforce unique values. |

`pytest -qs tests/test_query_plans.py` from `backend/` runs the production SQL
against disposable fixtures and prints the index paths PostgreSQL selects.
PostgreSQL may choose sequential scans on the eighteen-letter seed dataset or
different bounds for a generic prepared plan with optional filters. The
[recording guide](STAGE3-DEMO.md) explains how to present the observed plans.
