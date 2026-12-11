# Verification and limitations
Rendered in a temporary headless Google Chrome session. 14 screens × 2 widths = 28 PNG exports. Desktop 1440 px; mobile 390 px. Screenshots capture complete scrollable screens.
## Contrast
| Pair | Ratio | Target |
|---|---|---|
| Ink on paper | 12.95:1 | 4.5:1 normal text |
| Muted on paper | 5.51:1 | 4.5:1 normal text |
| Sheet on plum | 10.70:1 | 4.5:1 normal text |
| Plum on rose | 8.40:1 | 4.5:1 normal text |
| Green on sage | 7.44:1 | 4.5:1 normal text |
| Control border on sheet | 3.55:1 | 3:1 non-text boundary |

## Checks
- No uncaught JavaScript errors in the 28 screen renders.
- No horizontal document overflow at either exported width.
- All referenced images loaded. Font loading explicitly verified after requesting all families.
- Search, no-results, unread filter and return withdrawal were exercised.
- Representative desktop and mobile exports were visually reviewed. This is not a full accessibility audit.

## Prototype boundaries
The prototype is a set of fictional screen snapshots with a shared visual system. Draft text and memory-note edits do not persist or carry across navigation. Save labels are visual samples. Some cards are layout-only examples; Nia is the fully explored correspondence. Dates in old/new letter examples are illustrative and must be unified from records during implementation. Invitation and profile management are outside scope. The returned-copy screen can be explored from the screen selector; it does not simulate recipient consent. No live email, delivery tracking, authentication, notifications or backend privacy is implemented. Public hosting is not configured.

Do not accept this static prototype as evidence that sender-body access control or recipient consent has been implemented. Those requirements are specified for future implementation.

Gallery checks: all 14 tiles present; desktop/mobile switch works; all local gallery links resolve. Additional 320 px checks found no horizontal document overflow on all 14 screens. This does not replace manual keyboard and screen-reader testing.
