# Design

## Context

`CardView` (`src/ui/card/CardView.tsx`) renders the whole card and is used by `CardDetail` (routed from the Library, Decks and Duel tabs) and by the inline `Preview` in `CardPicker`. Both sit inside the `Screen` component's `ScrollView`. The app has no modal yet. `DeckReference` renders its own ability text and doesn't use `CardView`.

See proposal.md for motivation and specs/card-library/spec.md for behavior.

## Goals / Non-Goals

**Goals:**
- Both users of `CardView` get the new layout and modal with no changes of their own.

**Non-Goals:**
- A general modal or bottom-sheet system in `src/ui/kit.tsx`. There is one use today.

## Decisions

### React Native's `Modal`, owned by `CardView`

`CardView` keeps the opened ability in local state (`{ label, ability } | null`) and renders one `AbilityModal`, a new component in `src/ui/card/AbilityModal.tsx`. It uses `Modal` with `transparent`, `animationType="fade"` and `onRequestClose` for Android back.

Alternatives:
- *An Expo Router modal route*: needs a route in each of the three tab stacks, plus params to look the card up again, and would navigate away from the picker's preview state.
- *Expanding the text in place*: simpler, but moves the flavor text and stats around, and a modal is what was asked for.
- *A bottom-sheet library*: a new dependency with native code for a short text panel.

### Modal layout

A dimmed full-screen backdrop `Pressable` sits behind a centered panel as its sibling, not its parent, so taps on the panel don't close it and the text can scroll. The panel has a maximum height within the safe area. It holds the label, the name as a header, the text in a `ScrollView`, and the kit's `Button` titled "Close". Ability text can be 600 characters with line breaks, so it can overflow on small screens or with large font sizes.

Text goes through a plain `<Text>`, as elsewhere in `CardView`, so markup stays literal.

### Ability rows keep their label

Each row reads "Tier 1 — Set Type", as now, minus the text. The label stays because the name alone doesn't say which tier it belongs to. Rows are `Pressable` with the button role, at least 48 high, and a trailing `›` to show they can be tapped.

### Leader opens like the tiers; Ace text stays inline

The leader ability has the same shape as a tier (a required name plus text), so it behaves the same. An Ace's effect name is optional, so some Aces would have nothing to show but "Effect". The printed cut-out cards make the same split.

### Tags under the art

Tags sit centered between the art and the abilities, as on the printed cut-out cards. The name stays first on the card, with side padding that keeps it clear of the default frame's corner symbols.

### Type line drawn by `CardView`, outside the card

`CardView` returns a wrapper holding the type line and then the card, so the detail screens and the picker preview both get it without edits. The line stays centered and in the suit's color, now against the screen background. The card keeps its own accessibility label ("Typesetter, Character of Hearts").

## Risks / Trade-offs

- [Reading every ability of a card now takes four taps] → The deck reference still shows full text for play; the card view is for scanning.
- [Screen reader focus could reach the card behind the modal] → Set `accessibilityViewIsModal` on the panel, and check with VoiceOver or TalkBack on a device.
- [Modal behavior under Expo SDK 58 / React Native 0.88 may differ from memory] → Read the versioned docs before coding, as AGENTS.md requires.
