# Design

## Context

The rules live in `docs/rules.md` (with a `version` in its front matter) and are compiled into `assets/rules/rules.json` by `npm run rules:build`. The app reads only the JSON. `src/rules/__tests__/build.test.ts` checks that agreed rules appear in the text by regex, and `src/__tests__/rules.test.tsx` checks the quick reference screen. No set card text uses "play" as a noun, so only the rules document and its tests change. See proposal.md for why.

## Goals / Non-Goals

**Goals:**
- Setup step 5 reads as an ordered procedure: roll for first player, draw 7, optional mulligan, and Player 1 skips their first draw.
- "Action" is used for the per-turn allowance everywhere in the rules. "Play" stays as the verb.

**Non-Goals:**
- No app UI or data changes. The app doesn't enforce turn order or hand size.

## Decisions

**Player 1 skips their first draw instead of Player 2 getting an extra card.** Every turn already has a Draw phase, so "draw 1 additional card at the start of the first turn" overlaps with it and was misread. One exception to the Draw phase is simpler to state and to remember. Alternative considered: keep both first draws and give Player 2 an extra card (8 on turn 1). Rejected for now because it's harder to take compensation away than to add it after playtesting.

**Opening hand of 7.** Chance of no face card (12 of 52 cards are face cards): 6 cards ≈ 19%, 7 cards ≈ 14%, 8 cards ≈ 10%. With 7, Player 1 has 7 cards on turn 1 and Player 2 has 8, so the player who is behind on tempo is still ahead on cards. Alternative considered: 6 cards. Rejected because 1 game in 5 would start with Player 1 unable to summon.

**Mulligan only for hands with no face cards, once, by revealing the hand.** It targets the specific problem (no summon on turn 1) and revealing proves the hand qualifies, so no trust is needed. With one redraw, the no-face-card rate drops to about 14% × 14% ≈ 2%. Alternatives considered:
- A free mulligan for any reason: adds decisions and can be used to dig for specific cards.
- A mulligan to 6 cards: punishes the player for bad luck they didn't choose.
- Unlimited redraws: lengthens setup for little gain at a 2% rate.

The redrawn hand stands even if it also has no face cards. Both players may mulligan at the same time, because neither decision depends on the other's hand.

**D20 roll and the high roller chooses.** Players already have D20s. Letting the winner choose, rather than forcing them to go first, keeps the rule fair if going second turns out to be better.

**"Action" replaces the noun "play".** In the Turn Sequence, Bottom Row and Quick Reference, "Energy play" becomes "Energy action", "Character play" becomes "Character action", and "plays" becomes "actions". Phrases such as "make an action" read awkwardly, so the wording is "take" ("Take either or both of your actions"). The verb ("play an Ace", "play a face card") doesn't change.

**Version 1.4.0.** These are rules changes, not corrections, consistent with earlier minor bumps (1.1.0, 1.2.0, 1.3.0).

## Risks / Trade-offs

- [Going first may still be too strong or too weak] → Playtest. The next steps would be an extra card for Player 2 or recording who went first in the ledger (out of scope).
- [Players who learned "plays" may be confused] → The change is limited to terminology. The version bump shows the rules changed.
- [Regex tests miss a leftover "play" as a noun] → The tasks include a grep for noun uses after editing.
