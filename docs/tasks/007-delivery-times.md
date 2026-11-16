# Correct delivery times

Use PostgreSQL as the time authority. Direct sends deliver immediately; pen-pal
sends spend a configurable 60 seconds in transit. Add a reversible migration
allowing only the due in-transit -> delivered transition without content changes.
Run a delivery worker every 2 seconds, catch up on startup and before mailbox
reads, and poll the UI every 3 seconds. Record actual processing time as received
time, preserve expected arrival and sending times, and show local date/time/zone.
Test real PostgreSQL time boundaries, immutability, worker, visibility and catch-up.
