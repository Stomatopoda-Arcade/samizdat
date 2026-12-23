# Tasks

## 1. Ability modal

- [x] 1.1 Read the `Modal` docs for the project's Expo SDK and React Native versions, then add `src/ui/card/AbilityModal.tsx` as described in design.md (backdrop, scrolling text, Close button, `onRequestClose`). Verify with new tests in `src/ui/card/__tests__/AbilityModal.test.tsx` that it shows the label, name and literal text, and that the Close button, the backdrop and `onRequestClose` each call `onClose`.

## 2. Card view

- [x] 2.1 In `CardView`, replace the Tier 1–3 and Leader blocks with pressable rows showing label and name that open the modal; leave the Ace effect and timing blocks as they are. Update `CardView.test.tsx` and verify that ability text is absent until its row is pressed, that pressing Tier 2 shows only Tier 2's text, that markup is still literal, that rows have the button role, and that Ace text is shown without a press.
- [x] 2.2 Reorder `CardView` to name, art, tags, abilities, flavor, stats, and move the type line out of the card to just above it. Verify with `CardView` tests that check the order of the rendered text for a Character with tags and flavor, a Character with neither, and an Ace with both, and that the type line is above and outside the card for a Character and an Ace.

## 3. Integration

- [x] 3.1 Extend the Character detail test in `src/__tests__/library.test.tsx` to open and close an ability, and the picker preview test in `src/__tests__/decks.test.tsx` to do the same and check that the preview is still open and the slot unchanged. Verify that both pass.
- [x] 3.2 Run `npx expo lint`, `npx tsc --noEmit` and `npm test`, all clean.
- [x] 3.3 On a device (by the user; there is no simulator on this machine), check a Character in the Library and in the card picker, in light and dark mode: the type line readable above the card, the name clear of the corner symbols, long ability text scrolls, Android back and tapping outside close the modal, the scroll position is kept, and a screen reader stays inside the modal.
