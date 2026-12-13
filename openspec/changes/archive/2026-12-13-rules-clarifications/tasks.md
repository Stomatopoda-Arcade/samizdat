# Tasks

## 1. Rules text

- [x] 1.1 Check that `second-main-phase` has been applied (`docs/rules.md` shows Main 1 / Main 2 and version 1.1.0). If it hasn't, stop and apply it first.
- [x] 1.2 In `docs/rules.md`, add a short Key Terms list (ready, exhaust, in play, HP, Energy card) and replace "Leader health" with "Leader HP" in Required Supplies. Verify with `grep -niE "health|control" docs/rules.md`, which should return no game-term hits.
- [x] 1.3 In `docs/rules.md`, add the following clarifications:
  - Bottom Row: Aces are played only in your own Main phase; a spent Ace is an Energy card of its suit; playing an Ace counts as playing an Energy card.
  - Leader Zone: the 20 HP cap; your Leader isn't one of "your Characters".
  - Character Stats: 0 total Defense can't be prevented.
  - Turn Sequence: start-of-turn effects happen before the Ready phase.

  Verify each against its requirement in `specs/rules-reference/spec.md`.
- [x] 1.4 Rewrite Combat Rules in `docs/rules.md` to cover:
  - "combat" means the Combat phase;
  - one attacker per blocker unless a card says otherwise;
  - divided damage for multiple blockers or attackers;
  - a blocked attacker stays blocked;
  - "when X attacks" triggers when attackers are declared;
  - damage lasts until end of turn, and defeat is when damage this turn is at least total Defense;
  - the meaning of "until end of combat", "until end of turn" and "until your next turn".

  Don't refer to any other game. Verify against the "Blocking assignments" and "Damage and effect durations" requirements.
- [x] 1.5 In `docs/rules.md` Quick Reference, add one-line notes for the HP cap, divided damage and "Aces only in your Main phase". Bump the version to 1.2.0 and run `npm run rules:build`. Verify that `npx jest src/rules src/__tests__/rules.test.tsx` passes and that the quick reference still fits one screen.

## 2. Demo set

- [x] 2.1 Apply the card rewrites from the design.md table to `sets/demo/set.json`, keep all ids, and set `version` to 2.0.0. Verify that `grep -niE "health|control|under it|opposing Character attacks|blockers are declared" sets/demo/set.json` returns nothing and that every Ace's timing is "Your Main Phase.".
- [x] 2.2 Run `npm run set:demo` to regenerate `assets/sets/demo.zip`. Verify that `npx jest src/sets` passes, including the bundled-zip and schema checks.

## 3. Set format docs

- [x] 3.1 In `docs/set-format/example/set.json` and the README's inline copy, change Shoulder to Shoulder to timing "Your Main Phase." with text "Until your next turn, your Characters get +1 Defense while blocking." Verify that `npx jest src/sets/__tests__/docs.test.ts` passes.
- [x] 3.2 Update the README's `timing` field guidance to say that under the current rules Aces are played in your own Main phase, so timing should be "Your Main Phase.". Verify by reading the field table entry.

## 4. Integration checks

- [x] 4.1 Run `npx jest`, `npx expo lint` and `npx tsc --noEmit`, and verify that all pass.
- [x] 4.2 Run `openspec validate rules-clarifications --strict` and verify that it passes.

## Workflow follow-up

- Archive `second-main-phase` before this change, so the `rules-reference` deltas sync in order.
- Archive this change after the rules and card wording has been reviewed.
