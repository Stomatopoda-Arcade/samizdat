# Design

## Context

- The rules live in `docs/rules.md` (version 1.5.0). `npm run rules:build` compiles them to `assets/rules/rules.json`. `src/rules/__tests__/build.test.ts` checks that agreed clarifications are in the text, using regexes.
- `src/counters/model.ts` clamps Leader HP to 0–`LEADER_MAX` (20). Suit values only have a floor of 0, in `stepSuit`. `src/counters/repository.ts` loads saved values as they are.
- `src/sets/schema.ts` limits base stats with `LIMITS.maxStat: 20`. `npm run set:schema` generates `docs/set-format/set.schema.json` from that schema, and `src/sets/__tests__/docs.test.ts` checks the generated file is current.
- The demo set already has an extra-damage Character: Street Crier ("deals 1 extra damage"). This change makes that wording a defined rules term rather than introducing it.

## Goals / Non-Goals

**Goals:**
- The cap and extra damage are stated once in the rules, and card text can refer to them without restating them.
- The Counters behave the same way at 6 as the Leader counter does at 20.

**Non-Goals:**
- Counting the uncapped sum anywhere in the app. Players keep it in their heads in the rare case where it matters.

## Decisions

**Continuous cap, not excess-is-lost.** A total is min(6, sum), recalculated on every change. The alternative, matching the Leader HP rule where gains beyond the cap are lost, isn't well defined for lasting effects. A Leader's +1 Attack has no moment of "gain" for the excess to be lost at. It would also make the result of recruiting Energy out of a column depend on the order things happened.

**Extra damage is damage, not a stat.** It's added when the Character deals damage, so it counts toward defeating a blocker and can be prevented like any other damage. It isn't on the dice, so it never interacts with the cap. Rejected alternative: letting some Attack bonuses ignore the cap. That would bring back the tracking problem the cap solves.

**Extra damage needs damage to attach to.** A 0-Attack Character deals no extra damage. This matches the existing rule "A Character with 0 Attack deals no damage" and the trigger wording on the existing Street Crier ("When … deals damage"). It also stops a 0/1 Character with a damage ability from attacking for free.

**Divided damage adds extra damage once.** When an attacker has several blockers, or a blocker blocks several attackers, the extra damage goes to one recipient its player chooses. The alternative, adding it to each recipient, would multiply extra damage by the number of blockers.

**Where the text goes in `docs/rules.md`:**
- The cap goes in **Character Stats**, as a bullet after the total Attack/Defense definition, with a worked example of recruiting from a capped column.
- Extra damage goes in **Combat Rules → Resolve damage**, as a bullet, with the 6 + 3 = 9 example and the division rule.
- The 0-Attack note goes in **Required Supplies** and in the **Tracking stats** bullet.
- Both go in the **Quick Reference** under Stats and Combat.
- The frontmatter version goes to 1.6.0.

**Counter limit.** Add `STAT_MAX = 6` next to `LEADER_MAX` in `src/counters/model.ts` and clamp `stepSuit` to 0–`STAT_MAX` with the existing `clamp`. `loadCounters` clamps each suit value through the same helper. `CountersScreen` doesn't dim the Leader's step-up control at 20, so the suit controls aren't dimmed at 6 either. A tap at the limit does nothing, and no UI change is needed.

**Schema limit.** `LIMITS.maxStat` changes to 6, with a comment that it matches the rules' cap. It stays a separate constant from the counters' `STAT_MAX`: one limits card data and the other limits a table aid, and the sets module shouldn't depend on counters. `formatVersion` stays 1. This is a tightening, no bundled or known set exceeds 6, and a version bump would reject every existing set.

**Demo set revisions** (`sets/demo/set.json`, version 3.4.0 → 3.5.0):

| Character | Change | New Tier 1 text (Tiers 2 and 3 add +1, with totals in brackets) |
| --- | --- | --- |
| Kitchen Poet (Hearts) | +Attack → extra damage | "When you play an Energy card in Hearts, the Kitchen Poet deals 1 extra damage this turn." |
| Paper Smuggler (Diamonds) | Defense per Energy card → damage prevention | "Prevent the first 1 damage dealt to the Paper Smuggler each turn." |
| Typesetter (Spades) | unchanged | Kept as a conditional Defense bonus that matters early |
| Ink Chemist (Diamonds) | unchanged | Kept as a conditional Attack bonus that matters early |

Ability names stay ("Small Verses", "False Bottom"), so deck references and tier naming don't change. The Paper Smuggler change also removes the demo set's only ability that breaks the existing guidance against counting every Energy card in a column. Leader abilities and Aces that give stats are unchanged, and the cap limits them.

**Writing guidance** (`docs/set-format/writing-characters.md`):
- Add a section, "Prefer extra damage to stat bonuses". It explains the cap, says a flat stat bonus does nothing once a column is full, and recommends extra damage, damage prevention, card draw and HP effects. It allows a few stat Characters as early-game cards.
- Switch the "Choose effects that scale with a number" list to lead with extra damage.
- Change the base-stats bullets to say base stats are at most 6.
- Add a checklist line.

## Risks / Trade-offs

- [Late games converge on 6/6 Characters that trade evenly] → The user accepted this. It will be playtested before any change.
- [Players must remember an uncapped sum to handle recruiting from an over-cap column correctly] → This only happens when an ability bonus stacks on a full column. The worked example in Character Stats covers it.
- [Changing the demo set changes its content hash, so phones on different app versions can't duel with it] → This is the same as every earlier demo set bump. The launch-time upgrade (set-import "Bundled demo upgraded") updates installed copies.
- [A third-party set with base stats above 6 stops importing] → It fails with a clear validation error naming the field. No such set is known.

## Migration Plan

Ship the rules, schema, counters and demo set together in one app release. Saved counters above 6 are clamped on load, and nothing else needs migrating.
