# Tasks

## 1. Counter model and storage

- [x] 1.1 Add `src/counters/model.ts` with `CounterState`, `FRESH_COUNTERS`, `LEADER_MAX`, `stepSuit`, `stepLeader` and `resetCounters`, clamping suits to ≥ 0 and the Leader to 0–20. Verify with `src/counters/__tests__/model.test.ts`: up/down per suit and stat, the floor at 0, the Leader cap at 20 and floor at 0, other suits untouched, and reset to every suit `0/1`.
- [x] 1.2 Add migration 6 in `src/db/migrations.ts` creating the single-row `counters` table with CHECK constraints (design §2). Verify by extending `src/db/__tests__/migrate.test.ts`: the table exists after migrating, a second row is rejected, and out-of-range values are rejected.
- [x] 1.3 Add `src/counters/repository.ts` with `loadCounters(db)`, which returns `FRESH_COUNTERS` when there is no row, and `saveCounters(db, state)` as an upsert. Verify with `src/counters/__tests__/repository.test.ts` on `openTestDb`: fresh on an empty table, a saved state round-trips, and saving twice keeps one row.
- [x] 1.4 Add `src/counters/store.ts` (`useCountersStore`) with `load`, the step actions and `reset`, using optimistic updates and saves chained in order (design §3). Verify with a store test that several quick steps end with the database holding the last state, and that a failed save sets `error`.

## 2. Reset when a duel starts

- [x] 2.1 In `src/duel/machine.ts`, make `joinDuel` and `completeHandshake` save `FRESH_COUNTERS` once the duel is active. Verify in `src/duel/__tests__/machine.test.ts`: non-fresh counters are fresh after joining and after the host completes the handshake, and they are unchanged by `hostDuel`, `cancelHosting`, `abandonDuel` and settlement.
- [x] 2.2 In `src/duel/actions.ts`, reload `useCountersStore` after `joinWithOffer` and `scanAccept`. Verify by checking that the store shows fresh values after those actions, in the existing duel action/UI test or a new one.

## 3. Counters screen and entry points

- [x] 3.1 Build `src/ui/duel/CountersScreen.tsx`: a Leader card (−1 main, +1 secondary, "Leader defeated" at 0), four suit cards showing `A/D` with +1 main and −1 secondary per stat, Reset with `confirm`, keep-awake while focused, the store loaded on focus, and accessibility labels (design §6). Move `useKeepAwakeWhileFocused` to a shared UI module if needed, keeping the existing callers working. Verify with a `@testing-library/react-native` test: taps change the shown values, a confirmed Reset restores `0/1` and 20, and a cancelled Reset keeps the values.
- [x] 3.2 Add the route `app/(tabs)/duel/counters.tsx` and register `counters` with the title "Counters" in `app/(tabs)/duel/_layout.tsx`. Verify in `src/__tests__/navigation.test.tsx` (or `duel.test.tsx`) that `/duel/counters` renders the Counters screen.
- [x] 3.3 Add a "Counters" button to `IdleDuel` in `src/ui/duel/DuelHome.tsx` and near the top of `src/ui/duel/DuelSession.tsx`, both pushing `/duel/counters`. Verify in `src/__tests__/duel.test.tsx` that the button opens Counters from both the idle state and an active duel. The Hosting view shows no button.

## 4. Rules update

- [x] 4.1 Edit `docs/rules.md` (design §7): D20s 1 per player, 8 D6 per player for Character Attack/Defense, the app's Counters as an alternative to any dice, and the Character Stats, setup step 3, Leader Zone and Key Terms HP text. Bump `version` to 1.3.0. Verify by reading the Required Supplies section.
- [x] 4.2 Run `npm run rules:build` and add a supplies assertion to `src/rules/__tests__/build.test.ts`. Verify that the rules tests pass, including the check that the bundled JSON matches the source.

## 5. Integration checks

- [x] 5.1 Run `npx tsc --noEmit`, `npx expo lint` and `npm test`, and verify all three pass.
- [x] 5.2 Run `openspec validate add-play-counters --strict` and verify it passes.
- [x] 5.3 Manual check in a development build: open Counters with no duel, change values, kill and relaunch the app and check the values are kept, start a duel and check the counters are fresh, then open Counters from the session and check that back returns to the session.

## Workflow follow-up

- Archive the change with the OpenSpec archive workflow once it is implemented and reviewed.
