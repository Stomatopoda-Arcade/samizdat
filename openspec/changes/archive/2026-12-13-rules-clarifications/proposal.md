# Proposal

## Why

A review of the Underground Press demo set against `docs/rules.md` found cards that can't work under the rules and cards that rely on things the rules never define:
- One leader ability can never take effect.
- Two Aces are played on the opponent's turn, which the Energy-play rule doesn't allow for.
- Healing has no cap.
- "Your Characters" doesn't say whether it includes the Leader.
- "Combat", damage duration and multi-blocks are undefined.
- It's unclear whether spent Aces count as Energy cards.
- "Start of your turn" has no place in the turn order.
- A replacement effect can't stop 0-Defense defeat, but the rules don't say so.
- Cards and rules use different words for the same things (Health/HP, "control", "under it").

Players need these settled to play the demo set without arguing.

## What Changes

**Rules (`docs/rules.md`)**
- **No interrupts.** Aces are played only during your own Main phase, as your Energy play. Nothing is played from hand on the opponent's turn.
- **HP cap.** A Leader can't go above 20 HP. Healing beyond 20 is lost.
- **Leader is not a Character on the board.** Any card or rule that says "your Characters" or counts Characters doesn't include your Leader.
- **Combat clarified:**
  - "Combat" means the Combat phase.
  - Each blocker blocks one attacker unless a card says otherwise.
  - An attacker blocked by several Characters divides its damage among them as its player chooses.
  - A Character blocking several attackers divides its damage among them.
  - A blocked attacker stays blocked and deals no damage to the Leader, even if its blockers leave combat.
  - Damage on a Character lasts until end of turn, and a Character is defeated when its damage this turn is at least its total Defense.
  - "Until end of combat", "until end of turn" and "until your next turn" are defined.
- **Spent Aces are Energy cards.** An Ace in the Energy row counts as an Energy card of its suit, and playing an Ace counts as playing an Energy card of its suit.
- **Start of turn.** "At the start of your turn" effects happen before the Ready phase.
- **0 total Defense is final.** A Character with 0 total Defense is defeated immediately, and no ability can prevent it.
- **Terminology.** The rules use "HP" throughout, define "ready" (un-exhaust) and "exhaust", and say "in play" rather than "control".
- Rules version is bumped one minor step beyond `second-main-phase` (1.1.0 → 1.2.0) and `assets/rules/rules.json` is regenerated.

**Demo set (`sets/demo/set.json`, version 1.0.0 → 2.0.0)**
- Night Courier's leader ability, **Network of Runners**, is reworked so it can take effect.
- **Hidden Shelter** and **Barricade** become Main-phase Aces.
- **Ink Chemist's Indelible** is reworded so it removes the damage it survived.
- Card wording follows the rules: Health → HP, "control" → "in play", Paper Smuggler's "under it" → "in its column".
- Card ids stay the same, so saved decks keep working. `assets/sets/demo.zip` is regenerated.

**Set format docs**
- The example set's off-turn Ace (Shoulder to Shoulder) becomes a Main-phase Ace, so the README matches the rules.
- The `timing` guidance in the README says that under the current rules Aces are played in your Main phase.

**Out of scope:**
- The set format itself. `timing` stays a free-text field, and no schema change is made.
- Interrupts or any other off-turn plays, which may come back in a later rules version.
- Character base stats. The Night Courier stays 2/0 and needs Defense in its column, or a Defense bonus from your Leader, to survive being summoned.
- Any in-app enforcement of the rules.
- Automatically upgrading the demo set on devices that already installed 1.0.0.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `rules-reference`: new agreed clarifications on Ace timing (no interrupts), the Leader HP cap, the Leader not counting as a Character, combat and damage resolution, spent Aces as Energy cards, start-of-turn timing and 0-Defense defeat. The "Agreed rules clarifications" requirement's Ace-timing wording is updated.

## Impact

- `docs/rules.md`, `assets/rules/rules.json`
- `sets/demo/set.json`, `assets/sets/demo.zip`
- `docs/set-format/README.md`, `docs/set-format/example/set.json`
- Tests that pin the bundled rules, demo zip or README example: `src/rules/__tests__/build.test.ts`, `src/sets/__tests__/pack.test.ts`, `src/sets/__tests__/docs.test.ts`. They are regenerated, not rewritten.
- The demo set's content hash changes. Duels between a device on demo 1.0.0 and one on 2.0.0 are refused by the existing hash check until both have the new version.
- Depends on `second-main-phase`, which should be applied first because both edit the Turn Sequence and the rules version.
