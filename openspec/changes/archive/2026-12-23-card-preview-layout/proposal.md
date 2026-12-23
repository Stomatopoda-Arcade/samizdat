# Proposal

## Why

The card view shows the full text of four abilities at once, so a Character is a long wall of text and its tags and flavor text end up at the bottom. Showing ability names first, with the text one tap away, makes a card quick to scan and closer to the printed cut-out card, which already lists ability names only and puts Attack/Defense at the bottom.

## What Changes

- Tags move to between the art and the abilities.
- The line giving the suit symbol, card type and suit name (such as "♥ Character · Hearts") moves out of the card, to just above it.
- A Character's Tier 1, Tier 2, Tier 3 and Leader abilities show only their label and ability name. Tapping one opens a modal with the full ability.
- Flavor text sits between the abilities and Attack/Defense.
- Attack and Defense move to the very bottom of the card.
- Aces follow the same order (tags under the art, flavor text last) but keep their effect and timing text in full: an Ace has a single effect, and its name is optional.

The new order for a Character is: name, art, tags, abilities, flavor text, Attack/Defense, with the type line above the card.

The change applies wherever the card view appears: card detail in the Library, Decks and Duel tabs, and the inline preview in the deck builder's card picker.

### Out of scope

- The deck reference view, which keeps showing full ability text for use during a duel.
- The print sheet and cut-out cards.
- The set format and any stored data.
- The set and universe link below the card on the card detail screen.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `card-library`: "Card detail" changes so Character abilities show as names that open the full ability. "Card art box" no longer places the card's kind above the art. New requirements cover the order of the card's contents, the type line above the card, and the ability modal.

## Impact

- Code: `src/ui/card/CardView.tsx`, plus a new ability modal component beside it. `CardDetail` and `CardPicker` pick up the change without edits.
- Tests: `src/ui/card/__tests__/CardView.test.tsx`; a new `AbilityModal.test.tsx`; the Character detail test in `src/__tests__/library.test.tsx` and the picker preview test in `src/__tests__/decks.test.tsx`.
- Dependencies: none added. No native code, data or network changes.
