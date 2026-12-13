# Design

## Context

There are three sources of truth:
- `docs/rules.md` builds into `assets/rules/rules.json`.
- `sets/demo/set.json` packs into `assets/sets/demo.zip`.
- `docs/set-format/example/set.json` is mirrored in the README.

Each pair is checked for drift by an existing test. The demo set installs on first run only, and reinstalling it from the Library goes through the normal import path, so a higher version is offered as an upgrade. See proposal.md for the list of problems this fixes.

This change assumes `second-main-phase` is applied first: Turn Sequence is Ready, Draw, Main 1, Combat, Main 2, and the rules are at version 1.1.0.

## Goals / Non-Goals

**Goals:**
- Every demo-set card can take effect and is unambiguous under the rules.
- Card text uses only terms the rules define.

**Non-Goals:**
- Card art and flavor. Changing set format fields.
- Rebalancing beyond what each fix needs.

## Decisions

### Card rewrites (demo set 2.0.0)

The new texts below are proposals and should be reviewed before applying. Ids, names and flavor stay as they are.

| Card | Current | New |
|---|---|---|
| Night Courier: leader *Network of Runners* | Your newly summoned Characters with 0 Defense can attack the turn they are summoned. | Once per turn, one of your Characters can attack the turn it is summoned. |
| Ace *Hidden Shelter* (♥) | Timing: When an opposing Character attacks. Prevent all damage that attacking Character would deal this combat. | Timing: Your Main Phase. Choose an opposing Character. Until your next turn, prevent all damage it would deal. |
| Ace *Barricade* (♣) | Timing: When blockers are declared. Each of your blocking Characters gets +2 Defense until end of combat. | Timing: Your Main Phase. Until your next turn, your Characters get +2 Defense while blocking. |
| Ink Chemist T3 *Indelible* | When the Ink Chemist would be defeated, exhaust it instead. This happens once per duel. | When the Ink Chemist would be defeated by damage, exhaust it and remove all damage from it instead. This happens once per duel. |
| Reading Circle T1 | …regains 1 Health. | …regains 1 HP. |
| Kitchen Poet T2 | …regains 2 Health. | …regains 2 HP. |
| Kitchen Poet leader | …has 10 or less Health. | …has 10 or less HP. |
| Paper Smuggler T1 | …for each Diamonds Energy card under it. | …for each Diamonds Energy card in its column. |
| Ink Chemist T1 | …while you control a Spades Character. | …while you have a Spades Character in play. |
| Street Crier T2 | …while you control three or more Characters. | …while you have three or more Characters in play. |

The reasons:
- **Network of Runners.** A once-per-turn limit replaces the 0-Defense condition, which no Character could ever meet. The fantasy of fast runners stays, and the ability only does something when you summon in Main 1, which works well with `second-main-phase`.
- **Hidden Shelter and Barricade** keep their defensive role by lasting "until your next turn" instead of interrupting combat. That way the effect still happens during the opponent's turn without anything being played then.
- **Indelible** has to remove the damage. Damage now lasts until end of turn, so without removing it the Ink Chemist would still have lethal damage on it and be defeated again straight away.

The alternative was to keep the off-turn Aces and define off-turn Energy plays. The user rejected that: no interrupts for now.

### Terminology: rules wording wins

The user asked that card text match the rules. The terms are:
- **HP**: the rules' term for Leader life. The Supplies line "Leader health" becomes "Leader HP".
- **ready / exhaust**: the rules introduce "ready" as the verb for un-exhausting, and the Ready phase uses it.
- **in play**: on your board. Used instead of "control", which the rules never define.
- **in its column**: the board layout term. Used instead of "under it", which could be confused with stacked face cards.

### Combat follows established TCG conventions

Combat is defined the way players of established attacker/blocker card games will expect, without naming any other game:
- Damage stays on a Character until end of turn.
- Damage is divided among multiple blockers, or multiple attackers, as its player chooses.
- A blocked attacker stays blocked.
- Effects that say "when X attacks" happen when attackers are declared.

The defeat rule changes from "in a single combat" to "damage this turn". Within the turn order they mean the same thing, because only Combat deals damage to Characters in the demo set. The new wording just has no gaps.

### Ace timing in rules, not schema

`timing` stays a free-text field in the set format. The rules say Aces are played in your own Main phase whatever their timing text says. The README tells set authors to write "Your Main Phase." This leaves room to bring interrupts back in a later rules version without a format change.

### Rules placement

The clarifications are folded into the sections they belong to, not collected into one appendix:
- Ace and Energy points: Bottom Row.
- Leader-is-not-a-Character and the HP cap: Leader Zone.
- Start of turn: Turn Sequence.
- Combat and durations: Combat Rules.
- 0 Defense: Character Stats.
- Terms: a short Key Terms list.

The Quick Reference gains one-line notes for the HP cap and divided damage, and must still fit on one screen.

### Versions

- Rules: 1.1.0 → 1.2.0 (clarifications, no turn-structure change).
- Demo set: 1.0.0 → 2.0.0, because card behavior changed.
- Example set: version unchanged. It's documentation and is never installed.

## Risks / Trade-offs

- [Devices that installed demo 1.0.0 keep the old card text, and the content hash check refuses duels with 2.0.0 devices] → The existing reinstall from the Library offers the upgrade. The app isn't released yet, so the impact is limited to testers.
- [Network of Runners may now be strong as a Leader] → It's limited to once per turn and the summoned Character still exhausts to attack. Rebalance in a later set version if play shows a problem.
- [Divided-damage rules add reading load] → Keep them to two sentences in Combat Rules and one line in the Quick Reference.
