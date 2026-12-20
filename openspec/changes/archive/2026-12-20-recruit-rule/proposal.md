# Proposal

## Why

Players often sit on a hand full of number cards they can't use. The Energy action allows only one a turn, while the face cards they need to summon or upgrade Characters never turn up. The mulligan fixes this only for the opening hand. Recruit gives players a costly, once-per-turn way to turn spare number cards, from hand or from the board, into a face card of their choice. It is also a comeback path after a Character is defeated and its face cards are shuffled back into the deck.

## What Changes

- A new **Recruit** rule. In your Main phase, as your Energy action, reveal 3 number cards (2–10) from your hand, your Energy rows, or both. They must form one of:
  - **3 of a kind:** 3 cards of the same rank. You search for a face card (J, Q, K) of any of their 3 suits.
  - **Straight:** 3 cards of the same suit with consecutive ranks. You search for a face card of any suit.
- You search your deck for the face card, reveal it to your opponent and put it in your hand. Then you put the 3 revealed cards into your deck and shuffle it, once. If no matching face card is left, you still recruit, but you get nothing.
- Aces, spent Aces and face cards can never be used to recruit.
- Recruiting uses the Energy action but doesn't count as playing an Energy card, so "when you play an Energy card" abilities don't trigger. Extra Energy plays that an ability grants can't be used to recruit.
- `docs/rules.md` gets a Recruit subsection under Turn Sequence and a Recruit line in the Quick Reference. The rules version goes from 1.4.0 to 1.5.0, and `assets/rules/rules.json` is regenerated.

**Out of scope:**
- Pairs, straights longer than 3 cards, straights with mixed suits, and recruiting more than one face card at a time.
- Searching for anything other than a face card, such as Aces or number cards.
- Limits on when to recruit beyond the Energy action, such as "not on your first turn" or "once per suit per duel". These are left for playtesting.
- Any change to card text, the demo set or the set format.
- Any in-app recruit helper or enforcement. The app still never runs gameplay.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `rules-reference`: new requirements that the bundled rules describe Recruit (what it costs, which combinations count, what can be searched for, and how it interacts with Energy abilities). The Turn quick reference requirement adds Recruit to the list of actions.

## Impact

- `docs/rules.md` (source of truth) and the generated `assets/rules/rules.json`.
- `src/__tests__/rules.test.tsx`: the quick reference test expects the Recruit line.
- `docs/roadmap.md`: a row for `recruit-rule` under the follow-up changes.
- No code, data format, storage or dependency changes.
