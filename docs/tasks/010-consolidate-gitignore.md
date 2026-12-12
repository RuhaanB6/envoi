# Consolidate ignore rules

Keep local credentials, dependencies, build output, caches, logs, editor
metadata and session handoff notes out of Git. Maintain one root ignore
file and keep the setup examples, project documentation, design gallery
and runtime assets visible to Git.

Verify representative paths with `git check-ignore` and confirm no tracked
files match the new rules. Verify the Stage 3 tests and frontend build before
fast-forwarding master.
