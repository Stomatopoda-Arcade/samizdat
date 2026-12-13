# Tasks

## 1. Deck set data model and migration

- [x] 1.1 Add `inferDeckSet(slots)` (most-used set among filled slots, ties to the earliest slot in `SLOT_IDS` order, null when empty) and `setId: string | null` on `Deck` in `src/decks/slots.ts`. Verify with unit tests for the majority, tie-to-Leader, single-card and empty cases.
- [x] 1.2 Append migration 5 in `src/db/migrations.ts`: `ALTER TABLE decks ADD COLUMN set_id TEXT`, then backfill each row with `inferDeckSet`. Verify with a test in `src/db/__tests__/migrate.test.ts` that seeds v4 decks (mixed, tied, empty), migrates them, and checks `set_id` and that the slots are unchanged.

## 2. Repository

- [x] 2.1 Carry `set_id` through `toDeck`, `insertDeck` and `replaceAllDecks`. Make `createDeck`/`createUntitledDeck` require a valid set id, and have `duplicateDeck` copy it. Verify by updating `src/decks/__tests__/repository.test.ts` (create stores the set, duplicate keeps the set, an invalid set id is refused).
- [x] 2.2 Make `updateSlot` refuse a non-null ref from a set other than the deck's, and any ref when the deck has no set, while always allowing `null`. Verify with repository tests for refused, accepted and clear cases.
- [x] 2.3 Add `setDeckSet(db, id, setId)`, which sets the set and empties all nine slots in one update. Verify with a repository test (filled deck → new set, all slots null, `updated_at` bumped; unknown deck id throws).

## 3. Evaluation and summaries

- [x] 3.1 Add the `'wrong-set'` status and an optional `{ setId }` option to `evaluateDeck` in `src/decks/validate.ts`. Check wrong-set before missing. A deck with a null set is never complete, and leaving the option out keeps today's behavior. Verify with `src/decks/__tests__/validate.test.ts` cases: wrong-set installed, wrong-set not installed, null set, option absent (snapshot path unchanged).
- [x] 3.2 Thread the option through `evaluateSlots`/`evaluateStoredDeck` in `src/decks/resolve.ts` (stored decks pass `deck.setId`; `src/duel/view.ts` stays as is), and replace `EvaluatedDeck.universes` with `set: { id, name, universeName }` using `getInstalledSet`/`getUniverse`. Verify that `npx tsc --noEmit` passes and that the existing duel tests still pass.
- [x] 3.3 Add a `'wrong-set'` label in `src/ui/decks/labels.ts`, and make sure every switch over `SlotStatus` handles it. Verify with `npx tsc --noEmit`.

## 4. Card picker

- [x] 4.1 Change `listEligibleCards` in `src/decks/picker.ts` to take the deck's set id (returning `[]` when it is null) and drop the universe and set filters. Verify by updating `src/decks/__tests__/picker.test.ts`: only the deck's set is offered while another set is installed, search stays within the set, and a null set offers nothing.
- [x] 4.2 Remove the universe and set chip rows and their queries from `src/ui/decks/CardPicker.tsx`. Show a message when the deck's set is not installed, and keep search and preview. Verify with `src/__tests__/decks.test.tsx`: the picker lists only the deck's set and shows no filter chips.

## 5. Set chooser, editor and list

- [x] 5.1 Add `src/ui/decks/SetChooser.tsx` and a thin route `app/(tabs)/decks/choose-set.tsx`, and register it in `app/(tabs)/decks/_layout.tsx`. Without `deckId`, choosing a set creates the deck and `router.replace`s to it. With `deckId`, it confirms when slots are filled and then calls `setDeckSet`. With no sets installed, it says a set must be installed and links to `/import`. Verify with `src/__tests__/decks.test.tsx` cases: create from the chooser, back out creates nothing, no sets installed, change set with confirm and with cancel, empty deck changes without confirm.
- [x] 5.2 Point the New deck button in `src/ui/decks/DeckList.tsx` at the chooser, replace the universes line with "Set · Universe" (or "`<setId>` (not installed)"), and update the empty-state copy to say a deck uses cards from one set. Verify with a `decks.test.tsx` case that the list row shows the set and universe names.
- [x] 5.3 In `src/ui/decks/DeckEditor.tsx`, show the deck's set and universe with a "Change set" button. For a null-set deck, show a prompt to choose a set in place of fillable slots. Render wrong-set slots with their reference. Verify with `decks.test.tsx` cases for a mixed legacy deck (wrong-set slot shown, incomplete), a null-set deck (prompt shown) and a deck whose set was removed (set shown as not installed).

## 6. Backup

- [x] 6.1 In `src/decks/backup.ts`, add a nullable, optional `setId` to `deckSchema`, always export it, and on import fill a missing key with `inferDeckSet`. Verify with `src/decks/__tests__/backup.test.ts` cases: a round trip keeps `setId`, an older backup without `setId` gets the inferred set with the slots unchanged, and an explicit `null` is kept.

## 7. Project docs and integration checks

- [x] 7.1 Update the `context` in `openspec/config.yaml` so it no longer says the deck builder may save mixed-set decks: each deck belongs to one set chosen when it is created. Verify that `openspec instructions proposal --change single-set-decks --json` shows the new context.
- [x] 7.2 Check that the duel flow still rejects mixed decks: a legacy mixed-set deck is shown as unavailable when hosting or joining, and its message is the incomplete one. Verify with the existing `src/__tests__/duel.test.tsx` plus one added case.
- [x] 7.3 Run `npm test`, `npx expo lint` and `npx tsc --noEmit`. Verify that all three pass cleanly.

## Workflow follow-up

- When archiving, update the `deck-builder` main spec Purpose ("from any installed cards") to say decks are built from a single installed set.
- Archive the change after review, and check that `openspec/specs/deck-builder/spec.md` no longer contains "Mixing sets and universes".
