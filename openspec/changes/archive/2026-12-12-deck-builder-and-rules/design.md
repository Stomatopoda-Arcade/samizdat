# Design

## Context

Builds on `set-library`, which provides the `cards` table, card references (`<setId>/<cardId>`), `CardView` and card detail routes. It also uses the backup section registry from `foundation-and-identity`. See proposal.md for motivation and specs/ for behavior.

## Goals / Non-Goals

**Goals:**
- Deck rules live in one pure, tested function, which the duel change reuses to validate an opponent's loadout.
- Decks keep working when sets are upgraded, and degrade visibly when sets are removed.
- The rules text has a single source in the repo that both people and the app read.

**Non-Goals:**
- Undo history for deck edits.
- A general Markdown renderer. Only the syntax the rules document uses is supported.

## Decisions

### Deck storage
- Migration 3 adds `decks(id uuid, name, leader_ref, spades_ref, hearts_ref, diamonds_ref, clubs_ref, ace_spades_ref, ace_hearts_ref, ace_diamonds_ref, ace_clubs_ref, created_at, updated_at)`. A reference is a `setId/cardId` string, or null for an empty slot.
- References aren't foreign keys to `cards`. Resolution happens when a deck is read, which is how removed or upgraded sets surface as "missing" without cascading deletes. Alternative considered: a `deck_slots` join table. Rejected because the deck has a fixed shape of nine slots, so fixed columns are simpler to query and validate.
- Every slot change saves immediately. Drafts are just decks that are incomplete.

### Deck validation
- `src/decks/validate.ts` exports `evaluateDeck(slots, resolveCard)`, which returns per-slot status (`ok | empty | missing | wrong-suit | wrong-kind | duplicate`) and `complete: boolean`. It's pure, so it's unit-tested without a database.
- The picker narrows its query by the slot's kind and suit, and leaves out references already in the deck. That enforces the singleton rule before validation ever runs.
- The deck's universes come from the resolved cards' sets and are shown as chips in the deck list.

### Reference view
- One route, `decks/[id]/reference`, renders a `DeckReference` component. It takes resolved slots and so has no database dependency, which lets the duel change render an opponent's deck through the same component.
- The layout is a vertical scroll: the Leader card first, then four suit sections. It isn't a horizontal grid, because phones are portrait and text has to scale with the device's Dynamic Type setting.
- `expo-keep-awake` is activated in the screen's focus effect and released when the screen loses focus.

### Rules source and rendering
- `docs/rules.md` becomes the single canonical rules text, written in Markdown with a front-matter `version:` field. It's built from `samizdat-rules.md`: zero-width characters stripped, heading structure fixed, clarification text added. `samizdat-rules.md` is then removed so there's only one source. A build script (`npm run rules:build`) parses it with `marked`'s lexer into a token JSON bundled as an asset. Headings become table-of-contents entries.
- A small renderer maps the token subset used (headings, paragraphs, lists, emphasis, strong, code span) to React Native `Text` and `View`. Unknown tokens render as plain text, so nothing is silently dropped. Alternatives considered: `react-native-markdown-display` and `react-native-marked`. Both are viable, but they bring larger dependency trees and an uncertain maintenance pace. `marked` is a very widely used parser, and the renderer subset is small.
- The quick reference is a separate hand-authored section of `docs/rules.md` (`## Quick Reference`), rendered on its own screen, so it stays alongside the rest of the rules text.

### Backup
- Registers a `decks` backup section with a zod-validated deck array. On import, decks are replaced as a whole inside the backup transaction. Card references that don't resolve on the target device simply show as missing.

## Risks / Trade-offs

- [Edited rules text might change gameplay meaning] → The rules clarifications go through the project owner's review as an explicit task before merge.
- [Fixed slot columns make future deck shapes (for example, two Aces per suit) a migration] → Accepted. Deck shape is a core game rule and changes rarely.
- [Upgrading a set can drop a card id a deck uses] → It surfaces as "missing" in the deck list, and the set upgrade confirmation names how many decks are affected.

## Open Questions

None.
