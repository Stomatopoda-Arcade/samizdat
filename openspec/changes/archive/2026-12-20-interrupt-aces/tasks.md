# Tasks

## 1. Rules

- [x] 1.1 In `docs/rules.md`, add an "Interrupts" section after Combat Rules. It covers the two windows, defending player only (no responses), timing deciding the kind of Ace (no timing means Main phase), one interrupt Ace per opponent's turn, no action cost, face down after resolving (no stats, not an Energy card), flipping with the Energy action or an extra Energy play (counts as playing an Energy card, optional), and interrupting Character abilities (a blocking Character can't be exhausted to pay). Verify the text answers every scenario in the ADDED requirements of the rules-reference delta.
- [x] 1.2 In `docs/rules.md`, update the existing text:
  - Bottom Row → Aces: played when its timing says. The spent-Ace bullet applies to face-up Aces, and a Main-phase play counts as an Energy play while an interrupt play doesn't.
  - Combat Rules steps 1–2: mark the two interrupt windows inline.
  - Turn Sequence: the Energy action bullet adds flipping, and the "never played during your opponent's turn" line is replaced with a pointer to Interrupts.
  - Key Terms: add Interrupt and Face-down Ace.
  - Quick Reference: the Actions list adds flipping, and a short Interrupts list is added.
  - Frontmatter version goes to 1.7.0.

  Verify against the MODIFIED requirements' scenarios. Check with `grep -n "never played during your opponent" docs/rules.md` that no old wording remains, and check that the Quick Reference still reads as one screen.
- [x] 1.3 In `src/rules/__tests__/build.test.ts`, replace the `/only during your own Main phases/` check with regex checks for both window names, defending player only, one interrupt Ace per opponent's turn, face down with no stats, flipping uses the Energy action, an interrupt play isn't an Energy play, and the blocking-exhaust restriction. Run `npm run rules:build` to regenerate `assets/rules/rules.json`, then verify `npx jest src/rules` passes.

## 2. Demo set

- [x] 2.1 In `sets/demo/set.json`, change Barricade to timing "After blockers are declared." with effect "Your blocking Characters get +2 Defense until end of combat.", and Hidden Shelter to timing "When an opposing Character attacks." with effect "Choose an attacking Character. Prevent all damage it would deal this combat.". Keep ids, names, effect names, tags and flavor. Leave Midnight Edition, Paper Stockpile and all Characters unchanged. Bump the version to 3.6.0. Verify `npm run set:demo` packs `assets/sets/demo.zip` without validation errors, and that `npx jest src/sets` passes.

## 3. Set-format docs

- [x] 3.1 In `docs/set-format/README.md`, rewrite the `timing` row to list "Your Main Phase." (the default), "When an opposing Character attacks." and "After blockers are declared.", with a pointer to the rules' Interrupts section. Add a short "Designing interrupt Aces" subsection: they cost no action, so keep effects narrow (one combat, one Character, defensive or a combat trick, not card draw or extra plays). Verify by reading the section, and verify with `grep -n "only in your own Main phase" docs/set-format/README.md` that the old guidance is gone.
- [x] 3.2 Change Shoulder to Shoulder in both `docs/set-format/example/set.json` and the README example block to timing "After blockers are declared." with effect "Your blocking Characters get +1 Defense until end of combat.". Verify `npx jest src/sets/__tests__/docs.test.ts` passes: the README matches the example, and the example validates and packs.
- [x] 3.3 In `docs/set-format/writing-characters.md`, add an "Interrupting abilities" section: name one of the two windows, pay by exhausting the Character (a blocking Character can't pay), and add once-per-turn wording if the effect could repeat. Add a matching checklist line. Verify by reading the doc end to end.

## 4. Integration

- [x] 4.1 Verify `npx expo lint`, `npx tsc --noEmit` and `npx jest` all pass.
- [x] 4.2 Verify `openspec validate interrupt-aces --strict` passes.

## Workflow follow-up

- Playtest Barricade and Hidden Shelter as interrupts, and the face-down/flip tempo, before archiving.
- Archive the change once it is implemented and reviewed.
