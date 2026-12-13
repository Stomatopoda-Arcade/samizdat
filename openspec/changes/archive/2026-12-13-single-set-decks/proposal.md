# Proposal

## Why

Free play duels only accept decks whose nine cards all come from one set, but the deck builder lets players mix cards from any installed sets. Players can build a whole deck and only find out it can't be used when they try to host or join a duel. Making the set a property of the deck, chosen when the deck is created, removes that trap and makes the builder match how decks are actually used.

## What Changes

- **BREAKING** (behavior): A deck belongs to exactly one set. **New deck** asks the player to choose an installed set before the deck is created, and the deck's set is saved with it.
- The card picker only offers cards from the deck's set. The universe and set filter chips are removed from the picker; name and tag search stays.
- Saving a card from another set into a deck slot is refused.
- A deck is complete only when all nine slots hold installed cards from the deck's set (on top of the existing composition and singleton rules).
- The deck editor shows the deck's set and universe and lets the player change the set. If the deck already has cards, changing the set requires confirmation and empties every slot.
- If the deck's set is not installed (removed, or the deck came from a backup), the deck shows its set as not installed and is incomplete, and its slots show as missing, as they do today.
- Existing decks are kept as they are. A schema migration gives each deck a set inferred from its cards (the set used by the most slots, ties going to the earliest slot in display order, so the Leader wins a tie). Slots holding cards from other sets are flagged as from the wrong set, and the deck is incomplete until they are replaced. A deck with no cards gets no set, and the player is asked to choose one before filling its slots.
- The Decks tab shows each deck's set and universe instead of the list of universes it uses.
- Duplicating a deck copies its set.
- Backups include each deck's set. Backups made before this change, which have no deck set, are imported with the set inferred the same way as the migration.
- The project context in `openspec/config.yaml` stops saying that the deck builder may save mixed-set decks.

## Out of scope

- Any change to duels: the handshake's single-set check stays as is, as a safeguard, and the QR payloads do not change.
- Decks that span sets in other play modes (universe-wide or multi-set formats). The deck's set field leaves room for them; they are not built.
- Automatically repairing mixed-set decks: no slot is emptied without the player asking for it.
- Moving a deck's cards to an equivalent card in another set (for example when the set is changed). Changing the set empties the slots.
- Changes to the card library, set import or set removal flows, beyond what they already show about decks that use a set.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `deck-builder`: Replaces "Mixing sets and universes" with a single-set requirement. Covers choosing the set when a deck is created, limiting the picker to that set, changing a deck's set, what counts as complete, how existing mixed-set decks are shown, the Decks tab showing the set, and decks restored from backups made before this change. (`data-backup` has no deck-specific requirements, so its spec does not change: decks are one of its generic sections.)

## Impact

- **Database**: Migration 5 adds `decks.set_id` and backfills it from each deck's slots.
- **`src/decks`**: `slots.ts` (`Deck.setId`), `repository.ts` (create, duplicate and set-change functions, refusing refs from another set in `updateSlot`, the set column), `validate.ts` (new `wrong-set` slot status, completeness), `resolve.ts` (deck set and universe in place of the universes list), `picker.ts` (limited to the deck's set), `backup.ts` (optional `setId`, inferred when absent).
- **`src/ui/decks`**: `DeckList.tsx` (opens a set chooser, shows the set), `DeckEditor.tsx` (set row with a change action, wrong-set slots), `CardPicker.tsx` (filter chips removed), plus a new set chooser screen and its thin route under `app/(tabs)/decks/`.
- **`src/duel/eligibility.ts`**: No behavior change. The single-set check now rarely fires, because mixed-set decks are already incomplete.
- **Tests**: deck repository, picker, validate, backup and migration tests, plus `src/__tests__/decks.test.tsx`.
- No new dependencies, and no networking.
