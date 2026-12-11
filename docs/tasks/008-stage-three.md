# Stage 3 database verification

## Goal

Prepare the existing Envoi app for the final CS348 demo. Show how it binds SQL
parameters, which queries its indexes support, and how PostgreSQL handles a
concurrent send or arrival.

## Changes

- Keep hand-written SQL and bind all request values through psycopg.
- Configure the shared pool explicitly for Read Committed. Keep guarded draft
  writes and the worker's row-locking query.
- Index active pen-palships by their second participant. The existing unique
  pair index already starts with the first participant.
- Add real PostgreSQL checks for text round trips, the pool's isolation level,
  a competing send, and two connections processing the delivery queue.
- Document the relevant code, how to inspect query plans, the recording flow,
  and the Stage 3 AI assistance.

## Acceptance

Draft CRUD, mailbox filters, options, and delivery behave as before. The new
index has a reversible migration. A duplicate send cannot overwrite the first
send, and the worker can process other arrivals while a row is locked.

## Live verification

Run the full suite against the project's PostgreSQL service in a disposable
database. Seed at revision 002 and compare all application rows after applying,
rolling back, and reapplying 003. Save all three measured query plans for the
recording and record the results in the handoff.
