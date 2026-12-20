# Proposal

## Why

Every Ace is played in your own Main phase, so defensive Aces announce themselves a turn early. The opponent just plays around them, and you have spent your Energy action on nothing. Barricade's blockers' bonus is answered by not attacking, and Hidden Shelter by attacking with a different Character. `rules-clarifications` removed interrupts to keep the rules simple and left room to bring them back later. This change brings back a narrow form of them so set authors have more freedom when designing Aces and Character abilities.

## What Changes

**Rules (`docs/rules.md`, 1.6.0 → 1.7.0)**
- **Interrupt windows.** The rules define two moments in the opponent's Combat phase when an interrupt can be used:
  - *When an opposing Character attacks*: after attackers are declared, before blockers.
  - *After blockers are declared*: before damage.
- **Only the defending player interrupts.** Interrupts are used only on the opponent's turn, so the active player can never respond and there is no chain or stack.
- **Ace timing decides how it's played.** An Ace whose timing names a window is an **interrupt Ace** and is played only in that window. An Ace with "Your Main Phase." or no timing is played in your Main phase, as today. **BREAKING** (rules): this replaces "Aces are never played during your opponent's turn."
- **One Ace per opponent's turn.** At most one interrupt Ace per opponent's turn.
- **Face down, then flip.** An interrupt Ace doesn't use an action. After its effect resolves, it goes face down in its suit's Energy row:
  - A face-down Ace gives no stats and isn't an Energy card.
  - In any later Main phase of yours, you may use your Energy action, or an extra Energy play from an ability, to flip it face up. It then becomes a spent Ace (+1 Attack / +1 Defense, an Energy card of its suit).
  - Flipping counts as playing an Energy card of its suit. Playing the interrupt doesn't.
- **Interrupting Character abilities.** A Character ability may name an interrupt window. The rules recommend exhausting the Character as the cost and say a blocking Character can't be exhausted to pay for an ability. The one-Ace limit doesn't apply to abilities.
- The Quick Reference gains an Interrupts line. `assets/rules/rules.json` is regenerated.

**Demo set (`sets/demo/set.json`, 3.5.0 → 3.6.0)**
- **Barricade** becomes an interrupt: "After blockers are declared." / "Your blocking Characters get +2 Defense until end of combat."
- **Hidden Shelter** becomes an interrupt: "When an opposing Character attacks." / "Choose an attacking Character. Prevent all damage it would deal this combat."
- Midnight Edition and Paper Stockpile stay Main-phase Aces. Characters are unchanged. `assets/sets/demo.zip` is regenerated.

**Set-format docs**
- `docs/set-format/README.md`: the `timing` row lists the three accepted timings and points to the rules. A short section on designing interrupt Aces says to keep them narrow (one combat, one Character, defensive or a combat trick) because they cost no action.
- The README and `docs/set-format/example/set.json` example Ace Shoulder to Shoulder becomes an interrupt, so the example shows both kinds.
- `docs/set-format/writing-characters.md`: a short section on interrupting abilities, with exhausting the Character as the cost.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `rules-reference`: the rules gain interrupt windows, the defending-player-only rule, Ace timing deciding when an Ace is played, the one-Ace-per-opponent's-turn limit, the face-down/flip cost and interrupting Character abilities. "Agreed rules clarifications" no longer says Aces are only played in your Main phase. "Spent Aces are Energy cards" excludes face-down Aces and says an interrupt play isn't an Energy play. The Quick Reference requirement gains an Interrupts scenario.

## Impact

- `docs/rules.md`, `assets/rules/rules.json`, `src/rules/__tests__/build.test.ts` (the "only during your own Main phases" check is replaced by checks for the new rules).
- `sets/demo/set.json`, `assets/sets/demo.zip`. The demo set's content hash changes, so phones on different demo versions can't duel until both are upgraded, as with earlier bumps.
- `docs/set-format/README.md`, `docs/set-format/example/set.json`, `docs/set-format/writing-characters.md`, plus any docs freshness test that pins the README example.
- No app code changes: Ace timing is already shown on cards (`CardView`) and in the deck reference (`DeckReference`).

**Out of scope:**
- A schema change. `timing` stays free text, with no enum or validation of the window names.
- In-app enforcement or tracking of interrupts or face-down Aces. Counters don't get a face-down state.
- Interrupts outside combat, or on your own turn.
- New interrupting Character abilities in the demo set. The rules and guidance allow them, and the demo Characters stay as they are.
- Balance changes to any other card.
