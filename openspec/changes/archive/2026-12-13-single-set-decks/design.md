# Design

## Context

A deck today is a name plus nine `setId/cardId` references in the `decks` table (migration 3). Nothing ties a deck to a set: `listEligibleCards` takes optional universe and set filters, and `evaluateDeck` checks only kind, suit, duplicates and whether each card is installed. The single-set rule is enforced only at duel time, by `duelDeckProblem` (`src/duel/eligibility.ts`), using `deckSetIds`.

`evaluateDeck` is shared. Stored decks reach it through `evaluateStoredDeck` (editor, reference, list, duel host/join). Duel snapshots reach it through `evaluateSlots` (`src/duel/view.ts`), which shows both players' frozen decks. Backups serialize decks through `src/decks/backup.ts`, with a zod schema that strips unknown keys. Requirements are in `specs/deck-builder/spec.md`.

## Goals / Non-Goals

**Goals:**
- Make the set a stored property of the deck, so the picker, the save path and completeness can all use it.
- Leave existing data (device decks and old backups) readable with no slots lost.
- Keep duel snapshot evaluation unchanged.

**Non-Goals:**
- Changing the duel payload, `DeckSnapshot`, or `duelDeckProblem`.
- A general "deck format" abstraction for future modes. A single `set_id` column is enough for now, and a future mode can add its own field.

## Decisions

### 1. Store the set as a nullable `decks.set_id` column (migration 5)
Add `set_id TEXT` (nullable, not a foreign key, the same as the slot refs) and backfill it in the same migration. `Deck` gains `setId: string | null`. Null exists only for decks that had no cards when they were migrated or restored. New decks always have a set.

*Alternative:* derive the set from the slots every time (the "locked by first card" model). The user chose to pick the set at creation, which needs it stored, because an empty deck still has a set.

*Why not a foreign key:* removing a set must not cascade into deck data or fail. "Deck set not installed" is a display state, like a missing card.

### 2. Backfill rule lives in one pure function
`inferDeckSet(slots): string | null` in `src/decks/slots.ts` (or a sibling module). It counts set ids over the filled slots and breaks ties by the first slot, in `SLOT_IDS` order, whose set has the top count. It returns null when no slot is filled. The migration (which reads rows and runs the function in JS, because SQL can't do this cleanly) and the backup import both call it, so the two upgrade paths can't drift apart.

### 3. Set check in `evaluateDeck` is opt-in
Add an optional `setId` argument: `evaluateDeck(slots, resolve, { setId })`.
- When the option is **absent** (duel snapshots), behavior is unchanged.
- When the option is **present** (stored decks), a filled slot whose parsed ref's set ≠ `setId` gets the new status `'wrong-set'`. This check runs **before** the `missing` check, so a wrong-set card shows as wrong-set even when it isn't installed (the spec requires this). If `setId` is null, the deck is never complete.

Status order: `empty` → `wrong-set` → `missing` → `wrong-kind` → `wrong-suit` → `duplicate` → `ok`. `evaluateStoredDeck` passes `deck.setId`. `evaluateSlots` gains the same optional argument, and `src/duel/view.ts` doesn't pass it.

*Alternative:* a separate deck-level flag instead of a slot status. Rejected: the editor already renders slot statuses, and the spec wants the offending slot itself flagged.

### 4. Repository enforces the set on write
- `createDeck(db, name, setId)` and `createUntitledDeck(db, setId)` require a set id, checked with `setOrUniverseId`. Whether the set is installed is checked by the UI that offers the choice, not the repository, so restores and tests stay simple.
- `updateSlot` refuses a non-null ref whose set ≠ the deck's `set_id`, and refuses any ref when `set_id` is null. Clearing a slot (`null`) is always allowed. This guards against stale picker state as well as the UI.
- New `setDeckSet(db, id, setId)` sets `set_id` and empties all nine slot columns in one `UPDATE`. The confirmation lives in the UI. When every slot is already empty, the UI skips the confirmation, and the same call works.
- `duplicateDeck` copies `setId`. `insertDeck`, `toDeck` and `replaceAllDecks` carry the column.

### 5. Picker locked to the deck's set
`listEligibleCards` takes the deck's `setId` as a required parameter, not a filter, and returns `[]` when it is null. The `universeId` and `setId` filters are removed. `CardPicker` drops the universe and set chip rows and their `listUniverses`/`listSets` queries, and keeps search and preview. When the deck's set isn't installed, the picker shows a short message instead of an empty list.

### 6. Set chooser as its own screen
New route `app/(tabs)/decks/choose-set.tsx`, a thin re-export of `src/ui/decks/SetChooser.tsx`. It lists installed sets grouped by universe and takes an optional `deckId` param:
- **No `deckId`** (the New deck button): choosing a set calls `createUntitledDeck(db, setId)` and `router.replace`s to the new deck, so Back returns to the list, not the chooser. Backing out creates nothing.
- **With `deckId`** (Change set in the editor, or the editor's "choose a set" prompt for a null-set deck): if the deck has any filled slot, it confirms with the shared `confirm` helper ("Change set? All nine slots will be emptied."), then calls `setDeckSet` and goes back.
- **No sets installed**: shows the message and a link to the Library import screen. `DeckList`'s button always navigates to the chooser, which handles this case.

*Alternative:* an inline modal on the Decks list. A route matches how the picker already works, gets the stack header and Back for free, and is easier to test with expo-router's testing utilities.

### 7. Summaries show the set, not universes
`EvaluatedDeck.universes` is replaced by `set: { id, name: string | null, universeName: string | null }`, looked up with `getInstalledSet` and `getUniverse`. Null names mean the set is not installed. `DeckList` and the `DeckEditor` header render "Set name · Universe name", or "`<setId>` (not installed)". Nothing else reads `universes` (checked: the duel code and `DeckReference` do not).

### 8. Backup format: additive, no version bump
`deckSchema` gains `setId: setOrUniverseId.nullable().optional()`. Export always writes `setId`. On import, a missing key is filled with `inferDeckSet(slots)`, and an explicit `null` is kept. Older app versions ignore the extra key, because zod strips unknown keys, so this needs no `BACKUP_VERSION` bump, in line with `src/backup/sections.ts`.

### 9. Duel side unchanged
`duelDeckProblem` keeps its explicit single-set check. Mixed-set stored decks are now incomplete, so they hit the "Incomplete" message first. The set-count branch becomes a safeguard. The `duel-handshake` spec stays accurate: its mixed-set scenario still holds, because such decks are unavailable.

## Risks / Trade-offs

- [A player with a legacy mixed-set deck sees it go from "complete" to "incomplete" after updating] → The editor names each wrong-set slot with its card reference. The rules text already says duel decks are single-set, so the deck couldn't be dueled before either.
- [Migration logic in JS rather than SQL] → The migration reads the deck rows, runs `inferDeckSet`, and writes `set_id` per row inside the migration's transaction. Deck counts are tiny. It gets a test in `src/db/__tests__/migrate.test.ts` alongside the existing ones.
- [Changing a deck's set loses its cards] → The change needs confirmation whenever a slot is filled. If they want to keep the original, players can duplicate the deck first.
- [Restoring a new backup into an older app] → The older app ignores `setId` and treats decks as it always did. This is acceptable.

## Migration Plan

1. Migration 5: `ALTER TABLE decks ADD COLUMN set_id TEXT`, then backfill each row with `inferDeckSet`. This runs at app start like the existing migrations. It is forward-only: like all migrations here, there is no down migration, and an older build would ignore the extra column.
2. Update `openspec/config.yaml` context: replace "The deck builder may still save mixed-set decks, but they can't be used in a duel." with a line saying each deck belongs to one set chosen when it is created.
3. When archiving, update the `deck-builder` spec Purpose, which says "from any installed cards", to say decks are built from one installed set.
