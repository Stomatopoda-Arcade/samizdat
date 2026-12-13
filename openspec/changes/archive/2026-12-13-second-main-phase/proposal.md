# Proposal

## Why

Several demo-set abilities ready (un-exhaust) Characters: the Street Crier's Tier 1 ("When the Street Crier is summoned, ready another of your Characters"), and the Ink Chemist's leader ability, The Workshop ("Upgrading a Character also readies it"). Under the current turn sequence these do almost nothing: every summon and upgrade happens in the single Main phase *before* Combat, and the Ready phase has already readied everything. A second Main phase after Combat lets a player attack, then summon or upgrade to ready an attacker so it can block on the opponent's turn. Players also get a real choice: commit cards before attacking, or hold them until after they see the combat result.

## What Changes

- The turn sequence becomes **Ready → Draw → Main 1 → Combat → Main 2**.
- The once-per-turn **Energy play** (number card or Ace) and **Character play** (summon or upgrade) stay once per turn *in total*. Each can be taken in either Main phase, but not once in each. Card flow per turn does not change.
- A Character summoned in Main 2 still has summoning sickness and can't attack until the player's next turn. In practice nothing changes, because Combat has already happened that turn.
- Ace timing "Your Main Phase." covers both Main phases. The rules say so explicitly, so existing sets need no edits.
- `docs/rules.md` is updated: the Turn Sequence section, the Quick Reference and the free-standing references to "the Main phase". The rules version goes from 1.0.0 to 1.1.0, and `assets/rules/rules.json` is regenerated.
- The Rules tab quick reference shows both Main phases.

**Out of scope:**
- Any change to card text, the demo set, the set format or its `timing` field values.
- Allowing a second Energy play or Character play per turn (one each per turn, across both Main phases).
- A turn-phase tracker or any in-app enforcement. The app still never runs gameplay.
- Duel compatibility checks on the rules version. Duels compare set content hashes only, as today.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `rules-reference`: the Turn quick reference requirement lists the new turn sequence with two Main phases. A new agreed clarification says the once-per-turn plays are shared across both Main phases and that "Your Main Phase." timing means either one.

## Impact

- `docs/rules.md` (source of truth) and the generated `assets/rules/rules.json`.
- `src/__tests__/rules.test.tsx`: the quick reference test expects Main 1 and Main 2.
- `docs/set-format/README.md`: only if its wording implies a single Main phase. The `"Your Main Phase."` timing examples stay valid.
- No code, data format, storage or dependency changes. Rules version display only; nothing else reads the version.
