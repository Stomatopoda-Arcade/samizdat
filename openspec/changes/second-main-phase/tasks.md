# Tasks

## 1. Rules text

- [ ] 1.1 In `docs/rules.md` Turn Sequence, replace the four steps with Ready, Draw, Main 1, Combat, Main 2. Before the list, state that the Energy play and the Character play are each once per turn *across both Main phases* (with an example: an Energy card played in Main 1 means no Energy play in Main 2). Main 2 refers back to Main 1's plays. Verify by reading the section against the "Two Main phases" requirement in `specs/rules-reference/spec.md`.
- [ ] 1.2 In `docs/rules.md`, add that a Character summoned in Main 2 has summoning sickness and can't attack until your next turn. Add that an Ace with timing "Your Main Phase." can be played in either Main phase (in the Aces bullet or the Turn Sequence). Update any other "Main phase" wording in the rules (e.g. Combat phase step references). Verify with `grep -n "Main" docs/rules.md`, which should show no singular-Main-phase leftovers.
- [ ] 1.3 Update the `docs/rules.md` Quick Reference to list `Main 1:`, `Combat:` and `Main 2:` as labelled lines, keeping `1 Energy play:` / `1 Character play:` and noting that they are shared across both Main phases. Bump the front-matter version to 1.1.0. Verify that the Quick Reference still fits one screen in the Rules tab.
- [ ] 1.4 Check `docs/set-format/README.md` for wording that implies a single Main phase. Leave the `"Your Main Phase."` timing examples as they are and adjust only explanatory prose if needed. Verify with `grep -ni "main phase" docs/set-format/README.md`.

## 2. Bundle and tests

- [ ] 2.1 Run `npm run rules:build` to regenerate `assets/rules/rules.json`. Verify that the script prints version 1.1.0 and that `src/rules/__tests__/build.test.ts` passes, since it checks the bundle matches `docs/rules.md`.
- [ ] 2.2 Update `src/__tests__/rules.test.tsx` "shows the quick reference on one screen" to expect `Main 1:` and `Main 2:` (and the shared-plays note) instead of `Main:`. Verify with `npx jest src/__tests__/rules.test.tsx`.

## 3. Integration checks

- [ ] 3.1 Run `npx jest`, `npx expo lint` and `npx tsc --noEmit`, and verify that all pass.
- [ ] 3.2 Run `openspec validate second-main-phase --strict` and verify that it passes.

## Workflow follow-up

- Archive the change once the rules wording has been reviewed. This syncs the `rules-reference` delta into the main spec.
