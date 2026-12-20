# Proposal

## Why

Players track each Character with two D6, one for Attack and one for Defense, but nothing stops a Character going above 6. When it does, players need another die or have to keep the number in their head. Energy alone already tops out at exactly 6/6 for a default 0/1 Character: five even cards plus the Ace give 6 Attack, and the base 1 plus four odd cards and the Ace give 6 Defense. A cap of 6 makes that ceiling a rule, so two D6 per Character are always enough. Only bonuses from abilities, Leaders and Aces stacked on top of Energy are trimmed.

## What Changes

- **BREAKING (rules):** A Character's total Attack and total Defense can't go above 6. The cap is continuous: each total is the lesser of 6 and the sum of everything that affects it, recalculated whenever any of those change. It is not like the Leader HP cap, where excess is lost.
- New rules term, **extra damage**: damage an effect adds to the damage a Character deals. Extra damage isn't Attack, isn't tracked on the dice and isn't limited by the cap. For example, a Character with 6 Attack and 3 extra damage deals 9. A Character that deals no damage, such as one with 0 Attack, deals no extra damage.
- Required Supplies and stat tracking mention that a D6 can't show 0, so a Character with 0 Attack can be tracked with its Defense die alone. This is a short note, not a new mechanic.
- Rules version goes from 1.5.0 to 1.6.0. The Quick Reference gains the cap and extra damage.
- **BREAKING (set format):** base Attack and base Defense must be at most 6, down from 20. Sets with a higher base stat fail validation. No bundled set has one.
- App Counters: each suit's Attack and Defense value stays between 0 and 6, so the step-up control does nothing at 6. Saved values above 6 are clamped to 6 when loaded.
- Character-writing guidance (`docs/set-format/writing-characters.md`) steers abilities away from flat Attack/Defense bonuses, which do nothing once a column is full, and toward extra damage and non-stat effects. It explains the cap, and uses extra damage as the scaling example.
- Demo set (Underground Press) is revised to match the guidance. Kitchen Poet changes from +Attack to extra damage. Paper Smuggler, whose bonus grows with every Diamonds Energy card, changes to a damage-prevention effect. Typesetter and Ink Chemist keep their stat bonuses as the set's examples of early-game stat Characters. The set version is bumped, so installed copies upgrade.

## Out of scope

- Any limit on Leader HP other than the existing 20, or on the extra damage itself.
- Rebalancing Leader abilities and Aces that give stats. They stay as written and are limited by the cap.
- A replacement for the D6 when a Character has 0 Attack, such as a special token or a different die.
- The app enforcing the cap on the cards in play. The app never runs gameplay. Only the manual Counters are limited.
- Any mitigation for late-game 6/6 stalls. These will be found in playtesting and handled in a later change if needed.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `rules-reference`: the bundled rules gain a stat cap of 6, define extra damage, note that 0 Attack can't be shown on a D6, and add both to the Quick Reference.
- `play-counters`: suit Attack and Defense values are limited to 0–6.
- `set-format`: base Attack and base Defense are limited to 6.

## Impact

- `docs/rules.md` and the generated `assets/rules/rules.json` (via `npm run rules:build`). Rules tests in `src/rules/__tests__/build.test.ts`.
- `src/counters/model.ts` (`stepSuit`), `src/counters/repository.ts` (clamp on load), and their tests. No Counters UI change.
- `src/sets/schema.ts` (`LIMITS.maxStat`), the generated `docs/set-format/set.schema.json` (via `npm run set:schema`) and set schema tests.
- `docs/set-format/writing-characters.md`.
- `sets/demo/set.json` and the bundled `assets/sets/demo.zip` (via `npm run set:demo`). The demo set's content hash changes, so both phones in a duel need the updated app before using the demo set together.
