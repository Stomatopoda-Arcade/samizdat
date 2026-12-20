# Proposal

## Why

The demo set's Reading Circle heals the Leader 1–3 HP at the start of every turn for free, and it still grows from Hearts Energy like any other Character. Using it costs the player no choice, which makes it the strongest passive in the set. The docs' example set also has a Hearts Character, the Letter Writer, whose ability is the same as the planned new Reading Circle. Readers of the set-format docs would see the same card twice.

## What Changes

- **Reading Circle (demo set) changes to a "Replacing Energy" Character**, built like the Dock Foreman:
  - New base stats **1 Attack / 4 Defense**.
  - Tier 1: "Energy cards in the Reading Circle's column, odd or even, don't change its Attack or Defense. Instead, when you play an Energy card in Hearts, your Leader regains 1 HP."
  - Tier 2 and Tier 3 each add 1 more HP when you play an Energy card in Hearts (2 and 3 in total).
  - The "start of your turn" trigger goes away. The tier names (Pass It On), leader ability (Safe House), tags and flavor stay the same.
- The demo set version goes from 3.6.0 to **3.7.0**, so installed copies of the demo set upgrade at launch. `assets/sets/demo.zip` is rebuilt.
- **The Letter Writer (example set) gets a column-based ability** in place of the duplicate heal. Its tiers are still named Dear Friend.
  - Tier 1: "When you play an Energy card in a column other than the Letter Writer's, the Character in that column deals 1 extra damage until end of turn."
  - Tier 2 and Tier 3 each add 1 more extra damage (2 and 3 in total).
  - The card is updated in both `docs/set-format/example/set.json` and its copy in `docs/set-format/README.md`.
- **The `writing-characters.md` guide is updated:**
  - The "One ability, three tiers" example table now uses the Reading Circle's new text.
  - The "Replacing Energy" section mentions the Reading Circle next to the Dock Foreman.

### Out of scope

- Any change to the rules (`docs/rules.md`), the rules bundle, or the app's code and UI.
- Any other demo or example Character, and the Reading Circle's leader ability.
- A rule that defines adjacent columns or "lanes". The Letter Writer's text says "a column other than the Letter Writer's", so no new keyword is needed.
- Balance changes beyond these two cards. Playtesting may change the numbers later.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. No requirement in `openspec/specs/` mentions specific card text, and the `set-import` bundled-demo upgrade requirement already covers the version bump. The change sets `skip_specs: true`.

## Impact

- `sets/demo/set.json`: the Reading Circle entry and the set version.
- `assets/sets/demo.zip`: regenerated with `npm run set:demo`. `src/sets/__tests__/pack.test.ts` checks that it is up to date and that fewer than half the demo Characters have base stats. After this change it is 2 of 8.
- `docs/set-format/example/set.json` and `docs/set-format/README.md`: the Letter Writer entry.
- `docs/set-format/writing-characters.md`: the tier example table and the Replacing Energy section.
- Players with the demo set installed get the new Reading Circle text at their next launch. Duels between phones with different demo versions fail the content-hash check until both phones have upgraded, as with every other demo update.
