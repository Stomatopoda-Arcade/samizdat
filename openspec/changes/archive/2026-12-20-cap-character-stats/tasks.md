# Tasks

## 1. Rules

- [x] 1.1 In `docs/rules.md`, add the stat cap to Character Stats: total Attack and total Defense can't go above 6. Each is the lesser of 6 and the sum, recalculated whenever anything changes. Include a worked example of recruiting from an over-cap column. Verify the text answers each scenario under "Character stat cap" in the rules-reference delta.
- [x] 1.2 In `docs/rules.md`, add extra damage to Combat Rules → Resolve damage. It isn't Attack, isn't on the dice and isn't capped. Include the 6 Attack + 3 extra damage = 9 example. A Character that deals no damage deals no extra damage. When damage is divided, the extra damage is added once, to one recipient its player chooses. Verify against the "Extra damage", "No extra damage without damage" and "Dividing extra damage" scenarios.
- [x] 1.3 In `docs/rules.md`, add the 0-Attack note (leave the Attack die off and track the Character with its Defense die alone) to Required Supplies and the Tracking stats bullet. Add the cap and extra damage to the Quick Reference Stats and Combat lists. Bump the frontmatter version to 1.6.0. Verify by reading the Quick Reference against the "Stat cap in the quick reference" scenario.
- [x] 1.4 Add regex checks for the cap, the continuous recalculation, extra damage, no extra damage without damage, dividing extra damage and the 0-Attack note to `src/rules/__tests__/build.test.ts`. Run `npm run rules:build` to regenerate `assets/rules/rules.json`, then verify `npx jest src/rules` passes.

## 2. Counters

- [x] 2.1 Add `STAT_MAX = 6` to `src/counters/model.ts` and clamp `stepSuit` to 0–`STAT_MAX`. Update its doc comment. Add model tests for stepping Attack and Defense up at 6 and stepping down from 6, then verify `npx jest src/counters` passes.
- [x] 2.2 Clamp each suit value to 0–`STAT_MAX` in `loadCounters` (`src/counters/repository.ts`). Add a repository test that a saved `8/3` loads as `6/3`, then verify `npx jest src/counters` passes.

## 3. Set format

- [x] 3.1 Set `LIMITS.maxStat` to 6 in `src/sets/schema.ts`, with a comment linking it to the rules' cap. Run `npm run set:schema` to regenerate `docs/set-format/set.schema.json`. Add schema tests that reject base Attack 7 and base Defense 7 and accept 6/6, then verify `npx jest src/sets` passes, including the docs freshness test.
- [x] 3.2 Change the `baseAttack` and `baseDefense` ranges in `docs/set-format/README.md` to "0 to 6" and "1 to 6", and verify that no "to 20" stat range remains with `grep -n "to 20" docs/set-format/README.md`.

## 4. Writing guidance and demo set

- [x] 4.1 In `docs/set-format/writing-characters.md`, add a "Prefer extra damage to stat bonuses" section. It explains the cap of 6, says flat Attack/Defense bonuses do nothing once a column is full, and recommends extra damage, damage prevention, card draw and HP effects, with a few stat Characters allowed as early-game cards. Lead the "Choose effects that scale with a number" list with extra damage, state base stats are at most 6, and add a checklist line. Verify by reading the doc end to end.
- [x] 4.2 In `sets/demo/set.json`, rewrite Kitchen Poet's Small Verses tiers to extra damage: "When you play an Energy card in Hearts, the Kitchen Poet deals 1 extra damage this turn.", with Tiers 2 and 3 adding another 1 and giving totals in brackets. Rewrite Paper Smuggler's False Bottom tiers to "Prevent the first 1 damage dealt to the Paper Smuggler each turn.", in the same pattern. Leave the Typesetter, Ink Chemist, Leader abilities and Aces unchanged. Bump the set version to 3.5.0. Verify `npm run set:demo` packs `assets/sets/demo.zip` without validation errors.

## 5. Integration

- [x] 5.1 Verify `npx expo lint`, `npx tsc --noEmit` and `npx jest` all pass.
- [x] 5.2 Verify `openspec validate cap-character-stats --strict` passes.

## Workflow follow-up

- Playtest late-game 6/6 stalls before archiving or in a follow-up change.
- Archive the change once it is implemented and reviewed.
