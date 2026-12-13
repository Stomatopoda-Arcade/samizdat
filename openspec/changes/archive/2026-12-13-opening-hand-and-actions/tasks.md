# Tasks

## 1. Opening hand

- [x] 1.1 In `docs/rules.md`, rewrite Pre-Duel step 5 as an ordered procedure:
  - Decide who goes first: each player rolls their D20, ties re-roll, and the high roller chooses to go first or second.
  - Both players draw 7.
  - Mulligan: a player whose opening hand has no face cards (J, Q, K) may reveal it, shuffle it into their deck and draw a new 7, once. The new hand stands.
  - The player going first skips the Draw phase of their first turn.

  Remove the "Player 1 may attack on turn 1" and "Player 2 draws 1 additional card" lines. Verify that `grep -nE "additional card|attack on turn 1|draw 6" docs/rules.md` returns nothing.
- [x] 1.2 In Turn Sequence step 2 (Draw phase) and the Quick Reference "Draw" line, note that the first player skips the Draw phase of their first turn. Verify that both places mention it.
- [x] 1.3 In `src/rules/__tests__/build.test.ts`, add rule checks for the D20 roll, drawing 7, the face-card mulligan and the first-turn draw skip. Verify that each new check fails against the old text (before 1.1) and passes after.

## 2. Actions terminology

- [x] 2.1 In `docs/rules.md`, replace the noun "play" with "action" in the Bottom Row (Aces), Turn Sequence and Quick Reference: "Energy action", "Character action", "two actions", "Take either or both of your actions", "whichever of your actions you didn't take". Keep the verb "play". Verify that `grep -nE "\b(plays|Energy play|Character play)\b" docs/rules.md` returns nothing, and read every remaining "play" in the file to confirm it's a verb.
- [x] 2.2 Update `src/rules/__tests__/build.test.ts` ("Ace uses the Energy play" check → `Playing an Ace uses this action`) and `src/__tests__/rules.test.tsx` (`1 Energy action:` and `1 Character action:`). Verify that both tests reference "action" and not "play".

## 3. Release

- [x] 3.1 Bump the `docs/rules.md` front matter version from 1.3.0 to 1.4.0 and run `npm run rules:build`. Verify that `assets/rules/rules.json` has version 1.4.0 and that `grep -cE "Energy play|Character play" assets/rules/rules.json` prints 0.
- [x] 3.2 Run `npx jest src/rules src/__tests__/rules.test.tsx` and verify it passes, including the quick reference fitting one screen.

## 4. Integration checks

- [x] 4.1 Run `npx jest`, `npx expo lint` and `npx tsc --noEmit`, and verify that all pass.
- [x] 4.2 Run `openspec validate opening-hand-and-actions --strict` and verify that it passes.

## Workflow follow-up

- Archive this change after the rules wording has been reviewed.
