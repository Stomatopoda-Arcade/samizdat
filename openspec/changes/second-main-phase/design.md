# Design

## Context

`docs/rules.md` is the single source of the game rules. `npm run rules:build` turns it into `assets/rules/rules.json`, which the Rules tab renders. Each `##` heading becomes a section, and `## Quick Reference` is the quick reference screen. The rules version in the front matter is only displayed. Nothing compares it between players, so a version bump has no compatibility effect. See proposal.md for why the change is wanted.

## Goals / Non-Goals

**Goals:**
- The rules text and the quick reference describe Ready → Draw → Main 1 → Combat → Main 2 clearly enough to settle table disputes.

**Non-Goals:**
- Changes to the renderer, the rules build script or the set format.

## Decisions

**Plays are shared across both Main phases, not doubled.** Each turn still has one Energy play and one Character play, and the player picks which Main phase to use each one in. Giving each Main phase its own plays would double the cards entering play per turn and rebalance every card. Sharing them keeps the game's pace and makes the second phase a timing choice, which is the point of the change.

**Ace timing is clarified in the rules, not the set data.** "Your Main Phase." in a set's `timing` field means either Main phase. Rewording set data would change content hashes for installed sets and break duels between players on different set versions. One sentence in the rules avoids that.

**Summoning sickness wording stays as it is.** "Can't attack until your next turn" already covers a Main 2 summon. A short note confirms it, so players don't read Main 2 as a loophole.

**Rules version 1.0.0 → 1.1.0.** This is an addition to gameplay that changes how turns play, so it gets a minor bump. The version is display-only.

**Structure in `docs/rules.md`.** The Turn Sequence list becomes five steps. Main 2 refers back to Main 1 instead of repeating the play list, and the "once per turn" limit moves into a short paragraph before the list. That way it clearly spans both phases. The Quick Reference keeps its `Label:` line style (`Main 1:`, `Combat:`, `Main 2:`) that the tests match on.

## Risks / Trade-offs

- [Players read "once per turn" as "once per Main phase"] → State the shared limit explicitly in both the Turn Sequence and the Quick Reference, with an example.
- [Previously generated `rules.json` drifts from `docs/rules.md`] → Regenerate with `npm run rules:build`. The `eas-build-post-install` hook regenerates it in cloud builds anyway.
