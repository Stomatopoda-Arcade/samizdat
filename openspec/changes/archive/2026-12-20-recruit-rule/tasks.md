# Tasks

## 1. Rules text

- [x] 1.1 In `docs/rules.md` Turn Sequence, add a `### Recruit` subsection after the actions list. It covers: Recruit is a use of your Energy action in your own Main phase (not extra Energy plays granted by an ability); reveal 3 number cards (2–10) from hand, Energy rows or both, forming 3 of a kind or a same-suit straight of 3; Aces, spent Aces and face cards can't be used; search your deck for a face card (any of the 3 suits for 3 of a kind, any suit for a straight), reveal it and put it in your hand, then put the 3 revealed cards into your deck and shuffle once; you may recruit with no matching face card left and find nothing; recruiting isn't playing an Energy card, and cards taken from an Energy row stop giving stats. Include one worked example of each combination. Verify by checking the section against every ADDED requirement in `specs/rules-reference/spec.md`.
- [x] 1.2 In the Energy action bullet of Turn Sequence, add a short clause that recruiting also uses this action, pointing to the Recruit subsection. Verify with `grep -n "Recruit" docs/rules.md`, which should show the bullet, the subsection and the Quick Reference line.
- [x] 1.3 In the `docs/rules.md` Quick Reference, add a `Recruit:` line to the actions block, for example "uses your Energy action: shuffle 3 of a kind (face card of one of their suits) or a same-suit straight of 3 (face card of any suit) into your deck". Bump the front-matter version to 1.5.0. Verify in the Rules tab that the Quick Reference still fits one screen.
- [x] 1.4 Add a `recruit-rule` row to the follow-up changes table in `docs/roadmap.md`. Verify by reading the table.

## 2. Bundle and tests

- [x] 2.1 Run `npm run rules:build` to regenerate `assets/rules/rules.json`. Verify that the script prints version 1.5.0 and that `src/rules/__tests__/build.test.ts` passes.
- [x] 2.2 In `src/__tests__/rules.test.tsx` "shows the quick reference on one screen", add an expectation for the `Recruit:` line. Verify with `npx jest src/__tests__/rules.test.tsx`.

## 3. Integration checks

- [x] 3.1 Run `npx jest`, `npx expo lint` and `npx tsc --noEmit`, and verify that all pass.
- [x] 3.2 Run `openspec validate recruit-rule --strict` and verify that it passes.

## Workflow follow-up

- Playtest Recruit. If it's rarely used, try making it not use the Energy action. If Tier 3 comes too reliably, add a once-per-suit-per-duel limit.
- Archive the change once the rules wording has been reviewed. This syncs the `rules-reference` delta into the main spec.
