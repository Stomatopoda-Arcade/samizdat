# Design

## Context

- The Duel tab is an Expo Router stack (`app/(tabs)/duel/_layout.tsx`). Its route files re-export screens from `src/ui/duel/`. `DuelHome` shows `IdleDuel`, `Hosting` or `DuelSession` depending on `useDuelStore`.
- App state lives in SQLite (`expo-sqlite`) behind `src/db` with numbered migrations (now at version 5). Zustand stores mirror tables for screens, for example `useDuelStore` mirrors the single-row `active_duel` table.
- Duel lifecycle steps are in `src/duel/machine.ts` (pure functions taking a `Db`, tested on `src/test/nodeSqlite.ts`). `src/duel/actions.ts` wraps them and refreshes the stores.
- `SUITS` (`spades`, `hearts`, `diamonds`, `clubs`) and `Suit` come from `src/sets/schema.ts`. `useKeepAwakeWhileFocused` and `confirm` already exist in `src/ui`.
- Backups export named sections (profile, ledger, decks, …) table by table. A new table is not included unless a section is added for it.
- See proposal.md for scope and specs/play-counters for behavior.

## Goals / Non-Goals

**Goals:**
- One saved counter state per device, shared by practice play and duels.
- Fast, large tap targets that work one-handed at the table, with no lag between a tap and the new value.
- Pure, unit-tested counter logic (clamping, stepping, reset), separate from storage and UI.

**Non-Goals:**
- Counters for more than one board, or more than one saved state.
- Animations, haptics or sound. They can be added later without changing the specs.

## Decisions

### 1. Pure counter model in `src/counters/model.ts`
`CounterState = { leader: number; suits: Record<Suit, { attack: number; defense: number }> }`, with `FRESH_COUNTERS` (every suit `0/1`, the default stats of a Character whose card gives none, and the Leader at 20), `LEADER_MAX = 20`, and pure functions `stepSuit(state, suit, stat, delta)`, `stepLeader(state, delta)` and `resetCounters()`. These clamp suit values to ≥ 0 and the Leader to 0–20. Clamping in one place keeps the UI, the store and the database in agreement and lets Jest test the rules directly.
*Alternative:* clamp in UI handlers. Rejected because the logic would be spread out and harder to test.

### 2. Storage: a single-row `counters` table (migration 6)
```sql
CREATE TABLE counters (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  leader INTEGER NOT NULL CHECK (leader BETWEEN 0 AND 20),
  spades_attack INTEGER NOT NULL CHECK (spades_attack >= 0),  spades_defense INTEGER NOT NULL CHECK (spades_defense >= 0),
  hearts_attack ..., hearts_defense ..., diamonds_attack ..., diamonds_defense ..., clubs_attack ..., clubs_defense ...
);
```
The migration does not insert a row. A missing row reads as `FRESH_COUNTERS`. `src/counters/repository.ts` exposes `loadCounters(db)` and `saveCounters(db, state)` (an upsert with `INSERT … ON CONFLICT(id) DO UPDATE`).
This follows the `active_duel` single-row pattern. Plain columns with CHECKs make invalid data impossible, unlike a JSON blob.
*Alternatives:* `expo-secure-store` or AsyncStorage. These are not meant for this kind of data or would add a dependency, and the app already uses SQLite for all state.

### 3. Zustand store with optimistic updates and serialized writes
`src/counters/store.ts` (`useCountersStore`) holds `status` and `counters`, and has `load()`, `step…()` and `reset()`. Each change updates the in-memory state right away, then queues a save. Saves are chained on a single promise so they finish in order and the last tap wins. A failed save keeps the in-memory value and sets an `error` that the screen shows.
Each tap writes one tiny row, which is cheap in SQLite, so debouncing isn't needed. Writing on every tap also means quitting the app right after a tap loses nothing.

### 4. Reset on duel start happens in the duel machine
`joinDuel` (joiner) and `completeHandshake` (host) call `saveCounters(db, FRESH_COUNTERS)` after the duel row reaches `active`. The machine stays the one place that defines "a duel starts", and the existing `machine.test.ts` style can test it. `actions.ts` then calls `useCountersStore.getState().load()` along with its existing `refresh(db)`. `hostDuel`, `cancelHosting`, settlement and `abandonDuel` don't touch counters.
*Alternative:* reset in `actions.ts` only. Rejected because a test of the machine would not cover it.

### 5. Route and entry points
- New route `app/(tabs)/duel/counters.tsx` → `export { CountersScreen as default } from '@/ui/duel/CountersScreen'`, registered in the duel `_layout.tsx` with title "Counters". It is a normal push, so back returns to wherever the user came from (idle or session).
- `IdleDuel`: a secondary "Counters" button under Host/Join.
- `DuelSession`: a "Counters" button placed near the top, under the opponent card, so it is easy to reach mid-game. It is a primary-style button while the state is `active`.
- The Hosting view doesn't get the button. Counters reset when the duel starts anyway.

### 6. Counters screen layout
- **Leader** card at the top: a large HP number, a big "−1" main button and a smaller "+1" secondary button. At 0 it shows "Leader defeated" text, with no other effect.
- **Suit grid**: a 2×2 grid, or one column on narrow screens, of suit cards. Each shows the suit symbol and name and the value as `A/D` in large type. Below that are two rows, Attack and Defense, each with a big "+1" main button and a smaller "−1" secondary button.
- **Reset** button (`variant="danger"`) at the bottom, behind `confirm(...)`.
- Accessibility: every control has an `accessibilityLabel` like "Hearts Attack, add 1", and each value has a label like "Hearts 2 Attack, 1 Defense". The suit colours follow the existing theme: hearts/diamonds use the danger/red tone if the theme has one, otherwise text colour.
- `useKeepAwakeWhileFocused('counters')`. It is moved to a shared location such as `src/ui/useKeepAwake.ts` if importing it from `decks/DeckReferenceScreen` makes the dependency awkward.
- The screen loads the store when focused. It shows nothing while `loading`, the same as `DuelHome`.

### 7. Rules text
Edit `docs/rules.md` and bump `version` to 1.3.0, then run `npm run rules:build`:
- Required Supplies: say the D20s are 1 per player, add 8 D6 per player (2 per Character, Attack and Defense), and add a paragraph saying the app's Counters can be used instead of dice.
- Character Stats: a "Tracking stats" bullet covering 2 D6 per Character or that suit's counter.
- Setup step 3, Leader Zone and Key Terms HP: the D20 or the app's Leader counter.
`src/rules/__tests__/build.test.ts` checks the supplies text. The existing test that the bundled JSON matches `docs/rules.md` catches a missed rebuild.

## Risks / Trade-offs

- [The phone locks or the app goes to the background mid-game] → Keep-awake while the screen is focused, and save on every change.
- [A player forgets that joining a duel wipes practice values] → This is the agreed behavior. The specs record it, and the fresh state matches game setup.
- [Double-taps register as two steps] → This is intended. The secondary controls fix overshoots.
- [A D6 tops out at 6, but a Character's stats can go higher] → Not covered by the rules text. Players handle it at the table, and the app counters have no upper limit.
- [Counter state is not in backups] → Accepted (out of scope). The data has no value after a game.

## Migration Plan

Migration 6 only adds a table, and the app treats an empty table as fresh, so existing installs need no data step. To roll back, ship a build without the feature. The extra table is harmless, but a downgraded app will refuse a newer schema version (the existing `migrate` behavior). This is the same for every migration in the app.
