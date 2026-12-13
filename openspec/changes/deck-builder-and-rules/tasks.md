# Tasks

## 1. Deck model and validation

- [ ] 1.1 Add SQLite migration 3 (`decks` with nine nullable slot references) and a deck repository (create, get, list, update slot, rename, duplicate, delete); verify migration tests from v2 and repository unit tests
- [ ] 1.2 Implement pure `evaluateDeck` returning per-slot status (`ok`, `empty`, `missing`, `wrong-suit`, `wrong-kind`, `duplicate`) and `complete`; verify unit tests cover each status, Leader-from-any-suit, Leader duplicating a suit Character, and a cross-universe complete deck
- [ ] 1.3 Implement deck name rules (trim, 1–40 characters) and duplicate naming (`<name> (copy)`, incrementing if taken); verify unit tests
- [ ] 1.4 Register the `decks` backup section (zod schema, export, replace-on-import inside the backup transaction); verify a backup round-trip test restores decks, and unresolvable references show as missing

## 2. Deck builder UI

- [ ] 2.1 Build the Decks tab list (name, Leader, complete/incomplete, universe chips, create action, empty state); verify manually with complete, incomplete and missing-card decks
- [ ] 2.2 Build the deck editor: nine slots with status indicators, inline rename, duplicate and delete with confirmation; verify manually each action and that edits persist across restart
- [ ] 2.3 Build the card picker: eligible cards only (kind, suit, not already in deck), universe and set filters, name or tag search, card detail preview, choose and clear; verify manually that a suit slot offers only its suit and a used Character is not offered for the Leader
- [ ] 2.4 Show the number of decks affected in the set upgrade and removal confirmations from `set-library`; verify manually by removing a set used by a deck

## 3. Deck reference

- [ ] 3.1 Build the `DeckReference` component (Leader with leader ability only, then Spades, Hearts, Diamonds, Clubs columns with base stats, Tier 1–3 and the suit's Ace; empty and missing slots in place), taking resolved slots as props; verify component tests for a complete deck and a deck with a missing Ace
- [ ] 3.2 Add the `decks/[id]/reference` route with tap-through to card detail preserving scroll position and `expo-keep-awake` while focused; verify manually that the screen stays on past auto-lock, and at the largest accessibility text size no ability text is truncated

## 4. Rules reference

- [ ] 4.1 Create `docs/rules.md` from `samizdat-rules.md` (strip zero-width characters, fix headings, add `version` front matter, add the agreed clarifications and a `## Quick Reference` section) and remove `samizdat-rules.md`; verify the project owner reviews and approves the rules text
- [ ] 4.2 Write `npm run rules:build` (marked lexer → token JSON asset with a table of contents) and run it as part of the app build; verify the generated JSON lists every rules section
- [ ] 4.3 Build the token renderer for headings, paragraphs, lists, emphasis, strong and code spans, with an unknown-token plain-text fallback; verify component tests render each token type and an unknown token as text
- [ ] 4.4 Build the Rules tab (version, table of contents → section, quick reference screen); verify manually in airplane mode that every table-of-contents entry opens its section

## 5. Integration checks

- [ ] 5.1 Run lint, typecheck and tests; verify all pass
- [ ] 5.2 On a device: build a cross-universe deck, open its reference, remove and reinstall one of its sets, export and import a backup; verify deck state matches the specs at each step
