# Send drafts

Add explicit confirmed Send action for the sender's saved drafts. Deliver
immediately for both modes in this local demo, setting all send/delivery times
atomically. No scheduler. Delivered letters are visible to recipients and locked
by the existing database trigger. Reject nonowners and repeated sends. Refresh
mailbox queries for both identities. Verify with real PostgreSQL tests and build.
