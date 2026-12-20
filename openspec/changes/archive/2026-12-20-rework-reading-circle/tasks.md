# Tasks

## 1. Reading Circle (demo set)

- [x] 1.1 In `sets/demo/set.json`, add `"baseAttack": 1` and `"baseDefense": 4` to `reading-circle`. Replace its tier texts:
  - Tier 1: "Energy cards in the Reading Circle's column, odd or even, don't change its Attack or Defense. Instead, when you play an Energy card in Hearts, your Leader regains 1 HP."
  - Tier 2: "When you play an Energy card in Hearts, your Leader regains another 1 HP (2 in total)."
  - Tier 3: "When you play an Energy card in Hearts, your Leader regains another 1 HP (3 in total)."

  Keep the tier names, leader ability, tags and flavor. Verify that `grep -n "start of your turn" sets/demo/set.json` shows only the Street Crier's leader ability.
- [x] 1.2 Bump the `version` in `sets/demo/set.json` from 3.6.0 to 3.7.0. Run `npm run set:demo` to rebuild `assets/sets/demo.zip`. Verify with `npx jest src/sets/__tests__/pack.test.ts`. It checks that the zip is up to date and that fewer than half the demo Characters have base stats.

## 2. Letter Writer (docs example set)

- [x] 2.1 In `docs/set-format/example/set.json`, replace the `letter-writer` tier texts:
  - Tier 1: "When you play an Energy card in a column other than the Letter Writer's, the Character in that column deals 1 extra damage until end of turn."
  - Tier 2: "When you play an Energy card in a column other than the Letter Writer's, the Character in that column deals another 1 extra damage until end of turn (2 in total)."
  - Tier 3: "When you play an Energy card in a column other than the Letter Writer's, the Character in that column deals another 1 extra damage until end of turn (3 in total)."

  Keep the names (Dear Friend, II, III) and add no base stats. Verify that the file is still valid JSON and passes the set schema, using the same check that `src/sets/__tests__/validate.test.ts` or the set-format docs use for the example. If no test covers the example, run it through `scripts/set-pack.ts`: `npx tsx --conditions=import scripts/set-pack.ts docs/set-format/example --out <scratch zip>`.
- [x] 2.2 Make the same text change in the Letter Writer copy in `docs/set-format/README.md` (around line 244). Verify that `grep -c "column other than the Letter Writer's" docs/set-format/README.md docs/set-format/example/set.json` reports 3 for each file, and that `grep -n "regains" docs/set-format/README.md docs/set-format/example/set.json` returns nothing.

## 3. Writing guide

- [x] 3.1 In `docs/set-format/writing-characters.md`, "One ability, three tiers", replace the example table with the Reading Circle's new tier texts. Leave the "Pass It On" naming bullet unchanged. Verify that `grep -n "start of your turn" docs/set-format/writing-characters.md` returns nothing.
- [x] 3.2 In the "Replacing Energy" section, add one sentence after the Dock Foreman table: the demo set's Reading Circle (1/4) uses the same pattern to heal the Leader. Optionally, mention under "Prefer extra damage to stat bonuses" that the example set's Letter Writer gives extra damage to another column. Verify by reading the section.

## 4. Integration checks

- [x] 4.1 Run `npx jest`, `npx expo lint` and `npx tsc --noEmit`, and verify that all pass.
- [x] 4.2 Run `openspec validate rework-reading-circle --strict` and verify that it passes.

## Workflow follow-up

- Playtest the Reading Circle at 1/4. If duels stall, try 1/3 or 2/3.
- Playtest the Letter Writer at Tier 3. If it is too strong, limit it to once per turn.
- Archive the change once it has been reviewed.
