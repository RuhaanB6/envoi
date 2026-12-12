# Decisions

Append-only. One paragraph per decision, newest at the bottom. Record the
decision and why, not the discussion.

## 2026-09-02 — Stack: FastAPI + React + raw psycopg3, no ORM

Backend is FastAPI with uvicorn; the frontend is React + TypeScript on Vite with
TanStack Query, React Router, React Hook Form + Zod, and Tailwind. Database
access is psycopg 3's `ConnectionPool` with raw parameterized SQL and **no ORM**,
because the SQL is what CS348 grades and an ORM would hide it. Ruled out: any
ORM, the MERN stack, Supabase/PostgREST (hides the SQL layer), and Flask (it
would duplicate an existing resume project).

## 2026-09-02 — Migrations: yoyo, plain .sql forward + rollback pairs

yoyo-migrations over Alembic, because Alembic is built around SQLAlchemy models
we deliberately do not have. Each migration is a hand-written `.sql` file with a
matching `.rollback.sql`, which keeps the schema reviewable as SQL and makes
"apply, roll back, apply again" a real test.

## 2026-09-02 — Postgres 17 locally via Docker, Neon later

Docker Compose runs Postgres 17.6 pinned to match what Neon supports, so moving
to the cloud is a `DATABASE_URL` change and nothing else. Deploy targets: Neon
for the database, Render for the API, Vercel for the frontend — which also
covers the course's cloud bonus.

## 2026-09-17 — Domain: a letters app

The product is a place where letters behave like letters: you write to someone,
send it, and it leaves you. It is not a chat app with stationery. Two strictly
separate modes — pen-pal correspondence between two users, and one-off direct
sends via a share link to anyone. Correspondence with one person is a
first-class object with its own history. CS348 is the excuse, not the point;
every decision is made as if the app outlives the course.

## 2026-09-17 — Delivery takes time, based on distance

Pen-pal letters are delayed by a duration derived from the city-level distance
between the two users (opt-in location). This is the visual and emotional core:
letters as signals crossing space, so the UI is built around a letter in transit
rather than an inbox. The delay function and its range are still undecided. The
goal is not a Slowly clone, and the delay applies to pen-pal mode only — direct
sends are instant or scheduled.

## 2026-09-17 — Memory model: the sender keeps a stub, not the body

Once a letter is delivered the sender retains only a stub — recipient, date,
subject, word count, distance — and not the text. To reread it, the sender asks
the recipient, who approves or denies; a recipient may also "return" a letter
unprompted. This makes sending a decision and creates an interaction no
messaging product has. Marked "to confirm" in `docs/project-context.md`: whether
this is the default (vs. the sender keeping a copy), and whether direct sends to
non-users are exempt — probably yes, since nobody can approve a request.

## 2026-09-17 — Letters are immutable after delivery

Edit and delete are allowed only while a letter is in `draft` or `scheduled`.
This is enforced inside the stored procedure, not in the API or the UI, so the
rule holds no matter what calls the database. It also gives Requirement 1's CRUD
a real business rule to defend.

## 2026-09-17 — Real auth from the start

Username + email + password with argon2 hashing, and server-side sessions in a
database table rather than JWTs. Sessions being a table means they are part of
the schema work rather than a library's black box, and an httpOnly cookie is
simpler to reason about for a course demo.

## 2026-09-17 — Deferred past the MVP

Not in Stage 2 or 3, in rough order for later: real email delivery for direct
sends, the polished memory/return flow, pen-pal discovery and stranger matching,
gifts attached to letters, physical print-and-mail.

## 2026-11-11 — Finish Stage 2 with three tables

The approved deadline scope is users, canonical penpalships, and letters with one
sender and recipient. Local database-backed demo identity selection replaces
authentication. API-created letters remain drafts; triggers reject edits/deletes
of non-drafts and enforce pair membership. A single SQL report computes word
counts dynamically and returns aggregates plus the matching rows. Sending,
delivery scheduling, invitations, tags, memory permissions, animations, and cloud
deployment are excluded. The November 11 user request overrides the older plan.

## 2026-11-11 — Commit writes before sending success

The mailbox connection dependency uses FastAPI function scope. Live HTTP testing
showed that request-scope cleanup could otherwise commit after a client received
success. Explicit transaction blocks plus connection-context cleanup now complete
before the response is sent; a second connection verifies immediate persistence.

Draft visibility: only the sender sees drafts in mailbox rows, aggregates and
mode/status options. Recipients see non-drafts only. Shared report SQL enforces
this for both the list and report endpoints.

Explicit Send delivers both modes immediately for the local demo. The guarded
UPDATE atomically changes an owned draft to delivered, with delivery timestamps.
Existing triggers lock it afterward. No scheduler or migration is required.

Mailbox row and reader dates now show received time for delivered incoming
letters, sent time for outgoing letters and creation time for drafts. Incoming
in-transit dates are labeled Expected. Filters explicitly remain creation dates.

Recipient visibility now requires delivered status. In-transit letters remain
visible only to their sender; aggregates and options use the same rule.

Mailbox presentation now groups outgoing in-transit letters at the top when
present, followed by separate Received, Sent and Drafts sections. Each section
uses labeled colors, counts and From/To headings. Shared report filters apply
to every section; recipient visibility continues to require delivered status.

Delivery timing now uses PostgreSQL statement timestamps. Direct sends arrive
immediately; pen-pal sends default to 60 seconds (PENPAL_DELIVERY_SECONDS).
A pool-backed worker processes due letters every 2 seconds, including startup
catch-up. Mailbox requests also settle due arrivals. UI queries poll every 3
seconds. Received time records actual processing time; expected arrival stays
unchanged even after downtime. The migration permits only a due delivery status
change, preserving all letter content and dates except actual arrival/update.
Display dates include local time, seconds, and timezone; creation-date filters
remain UTC. Reference documentation: https://www.postgresql.org/docs/17/functions-datetime.html
and https://tanstack.com/query/latest/docs/framework/react/guides/polling

## 2026-12-11 — Make mailbox isolation explicit

Set pooled connections to Read Committed so a competing draft write rechecks
its guard after waiting for a row lock and each mailbox statement can see the
latest committed data. Keep the report aggregates and rows in one statement
and use `SKIP LOCKED` to let delivery workers claim different batches.

## 2026-12-11 — Index both sides of the active pair picker

Reuse the canonical unique pair index for `user_a_id` lookups. Add a partial
index for `user_b_id` on active pairs so either side of the picker can use an
index. Keep the picker SQL shared with the query-plan check.

## Envoi interface redesign

Retain all three supplied typefaces after comparing their roles. Inknut adds
character to the wordmark and page titles, but its dense forms make it a poor
choice for controls and long letters. Use Eczar for relationship names and
reading at 19–20 px with a 1.75 line height. Use Arsenal at 16–18 px for forms,
navigation and metadata, with 700 reserved for actions and labels. Bundle only
the four font files those roles need.

Keep cream canvas and a lighter sheet to establish the reading surface.
Ink clears 12.95:1 on cream and 14.22:1 on the sheet. Muted text clears 5.51:1
and 6.06:1 on those surfaces. Plum supports actions and focus, with 10.70:1
against sheet and 9.74:1 against canvas. Rose uses plum text at 8.40:1 for
transit and attention. Sage uses pine text at 7.44:1 for received and delivered
states. Use coral solely as a decorative edge. The light rule groups rows
without competing with their content. Use the darker control border for input
and button boundaries at 3.23:1 against canvas and 3.55:1 against sheet.

Keep the fountain-pen photograph on the landing page, with its credit. Give
correspondence rows and letter views space for names and text, and pair status
icons with words. The timeline groups by actual correspondent ID.
Move the graded report to a dedicated navigation item with its existing server
filters, aggregates and date semantics. Stack rows on narrow screens so all
report information stays available without horizontal scrolling.

The reference's sign-in and invitations become one entry into the existing
local demo. Use explicit draft saving and warn when leaving with unsaved work.
Review uses the configured delivery time and confirms the existing send
behavior. Journey graphics show status only. The demo keeps its sender copy.
Memory notes, return requests, read tracking and real accounts remain outside
the current product.

The landing page now frames the pen photograph in a tighter crop and places
its credit in the footer. The space below the main action explains the three
parts of the existing workflow, with one distinct icon for each step.

## Consolidate local ignore rules

Keep one root ignore file for both services. Ignore real dotenv files and
local tooling output, with exceptions for shareable dotenv examples. Keep
session handoff notes local and the recording guide, design gallery, and
runtime assets tracked.
