# Proposal

## Why

Players track Leader HP on twenty-sided dice, and they have nothing to track each suit's Character's Attack/Defense as Energy cards are played. Both players already have the app open at the table, so it can offer this tracking for players who would rather not use dice.

## What Changes

- Add a **Counters** screen in the Duel tab, with:
  - four suit counters (♠ ♥ ♦ ♣), each an **Attack/Defense** pair shown as `n/n`. Each starts at `0/1`, the default stats of a Character whose card gives none. The main control counts each value up, and a secondary control counts it down to fix a mis-tap. Neither value goes below 0.
  - a **Leader** counter that starts at 20 HP. The main control counts it down, and a secondary control counts it up to fix a mistake. It stays between 0 and 20, matching the rules' HP cap.
  - a **Reset** action, with confirmation, that sets every suit to 0/1 and the Leader to 20.
- The Counters screen opens from the idle Duel tab, so players can use it with no duel started, and from the active duel session.
- Counter values are saved on the device, so they survive closing the app. They reset to fresh values when a new duel starts on this phone. With or without a duel, the same set of counters is used.
- The screen stays awake while the Counters screen is open.
- Update the bundled rules (`docs/rules.md`, version 1.2.0 → 1.3.0), keeping dice as the default:
  - Required Supplies adds 8 six-sided dice (D6) per player, 2 per Character, for tracking Attack and Defense, next to the existing D20s for Leader HP;
  - the rules say the app's Counters can be used instead of any of the dice;
  - Character Stats, setup, the Leader Zone and Key Terms mention both ways of tracking;
  - regenerate `assets/rules/rules.json`.

## Out of scope

- Tracking the opponent's board or Leader HP. Each player tracks their own on their own phone, and nothing is exchanged over QR.
- Working out Attack/Defense automatically from cards in play, base stats or abilities. The app never runs or enforces gameplay, so counters are manual aids only.
- Per-turn damage tracking on Characters, turn or phase tracking, and counter history or undo beyond the step-back controls.
- Ending a duel or recording a result automatically when the Leader reaches 0.
- Including counter values in encrypted backups.
- Removing dice from the rules. D20s and D6s stay the listed supplies for players who prefer to track physically. The counters are an optional alternative.

## Capabilities

### New Capabilities
- `play-counters`: the manual suit Attack/Defense counters and the Leader HP counter: their ranges, controls, reset, saving, and where they open in the Duel tab.

### Modified Capabilities
- `rules-reference`: the bundled rules list D6s for tracking Character stats and say the app's Counters can replace any of the dice.

## Impact

- New: a counters module under `src/counters/` (state, persistence, store), a `Counters` UI under `src/ui/duel/`, and a route `app/(tabs)/duel/counters.tsx` registered in the duel stack layout.
- Database: a new migration (version 6) adds a single-row `counters` table.
- `src/ui/duel/DuelHome.tsx` (idle view) and `src/ui/duel/DuelSession.tsx` get a button that opens Counters.
- `src/duel/actions.ts`: starting a duel (joining, or the host completing the handshake) resets the counters.
- `docs/rules.md` and the generated `assets/rules/rules.json`.
- No new dependencies and no networking.
