# Envoi — visual direction and UX specification
Version 1.0 · November 14, 2026 · Design exploration, not production implementation

## Intent and limits
A beautifully typeset home for ongoing pen-pal relationships. The first question every signed-in screen answers is “Who am I writing to, and what happens next?” Preserve the approved navy, plum, cream and muted coral direction. No equals-sign motif, overlapping paper piles, fake stamps, stock portraits representing pen pals, or generated decorative assets.

This package is isolated in the chat’s visualization folder. No application/repository files were read or changed. All identities, messages, dates, counts and transit estimates are fictional. Prototype controls demonstrate navigation and local filtering; they do not send, persist, authenticate, track or retrieve anything. Public hosting has not been configured. Open index.html locally; its fonts, icons, photograph and PNGs are bundled for offline viewing.

## Direction decisions
- Inknut Antiqua provides C’s literary character in the wordmark and one major heading per screen. It does not appear in small labels, paragraphs or controls.
- Eczar provides A’s readable editorial hierarchy for relationship names, section headings and actual letter bodies. Arsenal handles the entire operational UI.
- A single fountain-pen photograph anchors the public page. Phosphor’s regular pen-nib icon repeats only in the identity and writing action. It is a shared open-source icon, not an exclusive trademark.
- Correspondences are calm rows. Relationship history becomes a chronological thread. A sender memory is visibly less like an open letter than received or returned content.
- The route is an illustrative progress line. It is not a map or live location. No geographic data or invented tracking precision is used.

## Foundations
| Token | Value | Rule |
|---|---|---|
| Paper | #F6EEE5 | Main canvas |
| Sheet | #FFF9F1 | Reading/writing surface |
| Ink | #252637 | Primary text |
| Plum | #533045 | Primary actions, selected controls, focus |
| Muted | #665D64 | Secondary readable text |
| Coral | #D59183 | Decoration only; never small text on paper |
| Rose | #EFDBD4 | Quiet supporting surfaces; plum text |
| Sage | #DEE7DF | Success/received surfaces; #314C3D text |
| Line | #D8CAC4 | Nonessential dividers |
| Control border | #967E8C | Input/secondary-button boundaries |

Spacing scale: 4, 8, 12, 16, 24, 32, 40, 48, 64, 80 px. Desktop page width 1180 px including 40 px side padding. Public hero may reach 1440 px. Top navigation 100 px high. Main top space 54 px. Content columns: flexible reading column plus 310 px context column, 52 px gap. Composer uses 275 px contextual column and 40 px gap. Letter text stays below 80 characters per line, ideally 55–70.

Radius: controls 5 px, sheets 3 px, supporting panels 5–6 px. Circular avatars and status markers only. No drop shadows. Borders convey grouping, rather than outlining every row twice. Initials are typographic UI, not illustrated assets.

## Exact type roles
| Role | Family / weight | Desktop size / line-height | Mobile |
|---|---|---|---|
| Wordmark | Inknut Antiqua 400 | 26 / 1.7 | 23 / 1.7 |
| Public hero | Inknut Antiqua 400 | 46 / 1.48 | 33 / 1.5 |
| Page title | Inknut Antiqua 400 | 36 / 1.55 | 27 / 1.55 |
| Relationship heading | Eczar 500 | 30 / 1.3 | 25–27 / 1.3 |
| Section heading | Eczar 500 | 24 / 1.35 | 24 / 1.35 |
| Letter text | Eczar 400 | 20 / 1.75 | 19 / 1.75 |
| UI body | Arsenal 400 | 18 / 1.5 | 18 / 1.5 |
| Controls | Arsenal 700 | 18 / 1.3 | 16–18 / 1.3 |
| Supporting text | Arsenal 400 | 16 / 1.5 | 16 / 1.5 |

Inknut title tracking -0.035em; wordmark -1.1 px. Other text uses normal tracking. Do not synthesize italic Eczar or intermediate Arsenal weights. Included Arsenal files are regular, bold and italic; Eczar is a 400–800 variable font; Inknut includes 400 and 500, though the approved headline treatment uses 400. Do not add a handwriting face. Font specimen includes accents, punctuation and ambiguous characters. Real internationalization needs user-script and glyph-coverage review; Latin samples are not proof of full language support.

## Information architecture and screen behavior
Public landing: logo, How it works anchor, Sign in, one Start a correspondence action. Headline explains the emotional premise; supporting copy explains the function. The lower section explains invitation, writing and return in plain language. Public account creation is intentionally outside this prototype.

Signed-in shell: Correspondences and Drafts; primary Write a letter action. The profile initial is a visual placeholder, not a working menu. On mobile navigation occupies its own row; primary writing action stays visible. Actual profile/settings navigation belongs in the future application’s existing structure.

Correspondences: all relationships, with explicit Unread / In transit / Up to date states. Show one status and one contextual action per person. Search by name; filters combine with search. No unread state indicated by color alone. Rows display relationship name, location and start date, then next action. Reading and writing do not require understanding decorative symbols. The fully explored relationship is Nia; Mira and Ada are layout samples. Production routing must preserve the selected person throughout.

Letters with Nia: newest-first history, no ambiguous left/right encoding. Each event names sender, date, title and status. Received letters can be read. Sent items expose only private memory metadata, never a body excerpt. In transit leads to status. Context column contains brief history, not a duplicate navigation menu.

Editor: recipient always visible; one reading-width writing surface, accessible multiline field, word count and save state. Primary next action Review letter. Review explains body hiding before sending. Optional private memory note, 160 characters. Do not extract or autofill the note from the letter body without explicit user choice. Production save behavior: 800 ms debounce after edits; show Saving, Saved or Couldn’t save; failure must retain draft and expose Retry. Warn before leaving only if unsaved edits would actually be lost.

Review/send: show recipient, estimated arrival and consequence of sending. Send is a separate explicit action. Production must disable repeat activation while pending, retain content on failure, permit retry without duplicate send, and announce success. The prototype is illustrative; editor changes are not carried across navigation. Its “Draft saved” is a sample state, not a persistence guarantee. Real send/in-transit dates must come from the same record; screenshots are separate fictional snapshots.

Transit: sent time with timezone, broad estimated arrival range, explicit current state and delivery state. Text equivalents remain visible. Route line is illustrative, never live GPS. States: scheduled, sent, in transit, delivered, delayed, failed. On delay replace expired estimate with “Taking longer than expected” and a clear next update; never leave a false countdown. Only backend-confirmed transitions may advance real progress. Do not promise notifications without implemented permissions/preferences.

Sender memory: recipient, sent and delivered dates, private memory note and body-hidden explanation. Sent body must not exist in the sender-view payload, DOM, preview, tooltip, search index, browser storage or analytics. This is a product/security requirement for future implementation, not something enforced by a visual prototype. Distinguish metadata from content in both the model and presentation.

Return: Request return opens a clear confirmation with optional 240-character message. It asks the recipient to share a copy; it never recalls or deletes the recipient’s original. Pending state says Awaiting Nia’s response, blocks duplicate requests, and allows withdrawal before response. Accepted reveals a labeled returned copy with consent date. Declined says “Nia chose not to return this letter” and offers Back to memory. Withdrawal/decline never reveal content. The recipient’s request review, consent mechanism, notification delivery and retention rules require product confirmation before implementation. Recipient consent is the exploration’s explicit assumption.

Empty/search/error: zero correspondences invites a known person; no search results offers a clear retry cue. Inline error belongs next to the failed operation, states what failed, preserves user work and includes Retry. Do not use decorative empty-state illustrations. Invitation controls here only disclose that an actual form is future work.

## Responsive rules
Breakpoint 760 px: two-column content becomes one column; context moves below primary content. Page gutter 22 px, writing sheet padding 22 px. Relationship rows become an initial plus content; status and action wrap under the relationship name. Filters wrap; search occupies full width above them. Timeline metadata stacks; route endpoints retain text, with the line shrinking between them. Public hero stacks copy first then 275 px photograph. Editor review action follows the writing surface on mobile; no floating control covers the letter. At 320–389 px prioritize wrapping text, never shrinking essential UI below 16 px. Verify 320, 390, 768, 1024 and 1440 px before production sign-off; exported images cover 390 and 1440 px.

## Accessibility and motion
Use landmarks, heading hierarchy, true buttons for actions and anchors for navigation. Minimum tap height 44 px; primary controls 46 px. Keyboard-visible 3 px plum focus ring with 4 px separation. Provide explicit input labels, current-page and pressed/selected states, and live save/status announcements. Decorative icon alt is empty; icon-only actions require accessible names. Status uses words plus icons. Text must meet WCAG AA contrast; see verification report for measured pairs. Dividers need not convey essential information. Do not infer a full accessibility audit from screenshots.

No default animation. Optional send confirmation may extend one thin ink-colored line for 180 ms after a successful action; honor prefers-reduced-motion by changing state instantly. No fake handwriting, drifting envelopes or recurring ink effects. No fountain-pen cursor that replaces a familiar input caret.

## Acceptance criteria for future work
1. First-time user can identify Start a correspondence on the public page and Nia’s next action on signed-in home without decoding symbols.
2. No screen shows more than one local primary task; global Write remains available where appropriate.
3. Inknut, Eczar and Arsenal load from bundled sources, with licenses preserved and no fallback-font screenshot accepted as final.
4. All person names and message records survive navigation correctly; no sample Nia route reused for Mira/Ada.
5. Sent body is hidden at the data boundary, while received and explicitly returned bodies remain accessible to authorized users.
6. Composer saving, send errors, duplicate submit, return declined/withdrawn, no results and delayed delivery have designed and verified states.
7. Keyboard, screen reader, 200% zoom, reduced motion and 320 px tests pass. No horizontal clipping or obscured primary actions.
8. Asset manifest retains origin, license, creator, intended use, path and hashes. No AI decorative assets enter the product.

## Reference application
Consulted Anthropic frontend-design for deliberate font roles, subject-specific visual choices, consistent action vocabulary, restraint, responsive design and screenshot critique. Its advice normally favors fewer type families; the user's explicit three-family merge governs this exploration. The approved cream/plum palette is retained because it is user-selected, not selected as a generic default. This is source consultation, not installation of a plugin or a claim of Anthropic endorsement.
Source: https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md
