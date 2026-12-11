# Envoi interface redesign

## Scope

Translate the approved local design package into the Vite application. Bring
the landing, correspondence list, relationship history, editor, reading,
review, and existing delivery status into one visual system. Preserve draft
CRUD, both send modes, the demo identity selector, and the graded SQL report
with every existing filter and aggregate.

## Approach

Use the bundled typefaces, photo, icons and licenses. Share view primitives
and route using the selected demo user, correspondent and letter IDs. Keep
explicit draft saving and send confirmation; use server responses to report
success. The sender retains the existing sent-letter copy. Omit invitations,
auth, unread tracking, private memory notes, and return requests.

## Acceptance

Compare the loaded UI with the reference PNGs at 390 and 1440 pixels and check
320, 768, 1024 and 200% zoom. Verify accessible names, keyboard focus, letter
wrapping, and real draft/send states. Run frontend lint, typecheck and build
and the PostgreSQL-backed tests. Record checks and remaining scope in handoff.

## Landing refinement

Give the page a tighter composition at desktop and mobile widths. Frame
the existing photo and move its credit to the footer. Use the space under
the hero to explain the real workflow: write a draft, choose how to send it,
and follow the correspondence. Keep the demo mailbox as the main action.
