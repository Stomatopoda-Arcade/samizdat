# Proposal

## Why

The opening-hand rules in `docs/rules.md` don't work as written:

- "Player 1 may attack on turn 1, subject to summoning sickness" can never apply. Player 1 starts with an empty board, and anything they summon on turn 1 has summoning sickness.
- Player 2's "1 additional card (7 in total)" collides with the normal Draw phase, so it's unclear whether players end up with 7 or 8 cards. In practice it gives Player 2 nothing.
- "Decide who goes first" doesn't say how.

Going first is a real advantage: each turn has a fixed allowance of one Energy action and one Character action, so Player 1 is always one action ahead and attacks first. Player 2 needs a clear compensation.

With 6-card hands, about 19% of Player 1's turn-1 hands have no face card, so they can't summon. That feels bad and should be rarer.

The rules also call the two per-turn allowances "plays". That word clashes with the verb "play" used throughout the rules ("play an Ace", "play a face card"). They should be called **actions**.

## What Changes

- **Who goes first:** each player rolls their D20, re-rolling ties. The high roller chooses to go first or second.
- **Opening hand:** both players draw **7** cards instead of 6.
- **Mulligan:** a player whose opening hand has no face cards may reveal it, shuffle it into their deck and draw a new 7. Each player may do this once.
- **First-turn draw:** Player 1 skips the Draw phase of their first turn. Player 2 draws normally. This replaces the "1 additional card" rule.
- **Removed:** "Player 1 may attack on turn 1, subject to summoning sickness."
- **Terminology:** "Energy play" and "Character play" become **Energy action** and **Character action**, and "two plays" becomes "two actions". The verb "play" (to play a card) is unchanged.
- Bump the rules version from 1.3.0 to **1.4.0**.

### Out of scope

- Recording who went first in the duel ledger. This would let the first-player win rate be measured later, but it changes the signed record format.
- Any other compensation for going second, such as Player 2 drawing an extra card. Revisit after playtesting.
- Any change to the number of actions per turn or to other turn phases.
- Card text in sets: no current set text uses "play" as a noun.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `rules-reference`: the quick reference and the "Two Main phases" and "Agreed rules clarifications" requirements say "actions" instead of "plays". A new requirement covers deciding who goes first, the 7-card opening hand, the face-card mulligan and Player 1 skipping their first draw.

## Impact

- `docs/rules.md`: Pre-Duel step 5, Bottom Row (Aces), Turn Sequence, Quick Reference, and the version number.
- `assets/rules/rules.json`: regenerated with `npm run rules:build`.
- `src/rules/__tests__/build.test.ts`: the "Ace uses the Energy play" check, plus new checks for the opening-hand rules.
- `src/__tests__/rules.test.tsx`: the quick reference test checks for "1 Energy action:" and "1 Character action:".
- No app code, data format, ledger or dependency changes.
