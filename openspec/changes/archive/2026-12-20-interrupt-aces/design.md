# Design

## Context

- The rules live in `docs/rules.md` (version 1.6.0). `npm run rules:build` compiles them to `assets/rules/rules.json`. `src/rules/__tests__/build.test.ts` checks the agreed clarifications with regexes, including `/only during your own Main phases/`, which this change replaces.
- Ace `timing` is free text in the set format (`src/sets/schema.ts`). `rules-clarifications` kept it free text on purpose, to leave room for interrupts. The app already shows timing on `CardView` and in `DeckReference`.
- The rules don't currently say "Aces are never played during your opponent's turn" in a single place: it appears in Bottom Row → Aces, in the Turn Sequence note on "Your Main Phase." and in the Quick Reference Actions list. All three change.
- Combat already has steps in order: Declare attackers → Declare blockers → Resolve damage → Defeat. The two windows sit between those steps.

## Goals / Non-Goals

**Goals:**
- Players can settle interrupt questions at the table from the rules text alone, with no stack, priority or chain to reason about.
- Turns stay at two actions: an interrupt never takes away the interrupting player's next Energy action.

**Non-Goals:**
- Any app support for interrupts beyond showing timing text, which already happens.

## Decisions

**Two windows, both in combat.** "When an opposing Character attacks" (after attackers, before blockers) and "After blockers are declared" (before damage). Together they cover the defensive tricks the demo set needs: cancel one attacker, or strengthen blocks. Rejected: a "When your Leader would take damage" window. Damage is dealt all at once, and a window inside damage resolution would need its own ordering rules. Rejected: windows outside combat, such as the opponent's Main phase. Those would let Aces counter summons and Energy plays, which is a different design space and needs more rules.

**Only the defending player interrupts.** This one rule removes chains: the active player has no way to respond, so every window resolves at most one Ace and any number of Character abilities, all from the same player. The order among the defending player's own interrupts in one window is theirs to choose. Rejected: a full stack with priority. It's too much for a game with no app enforcement.

**Timing text decides the kind of Ace.** The rules recognise exactly these timings: "Your Main Phase.", "When an opposing Character attacks." and "After blockers are declared.". No timing means Main phase. An Ace has one timing, so it's never a choice between playing it now or holding it. That keeps the balance between interrupt and Main-phase Aces in the card text. Rejected: letting any Ace be played either way. Every Ace would be held for the opponent's turn, because the interrupt route defers the cost.

**Face down, flip later (user's design).** An interrupt Ace costs no action. It goes face down in its Energy row and gives nothing until flipped, and flipping uses an Energy action in your Main phase. The user chose this over an earlier idea of putting the Ace sideways and losing the next turn's Energy action, because:
- Turns stay at exactly two actions.
- The cost is real but optional: the Ace's +1/+1 comes late, and flipping takes the place of a number card or a recruit that turn.
- Face down shows the state clearly on the table.

Flipping is an Energy play, so extra Energy plays from an ability (Paper Stockpile) can flip. This is unlike recruiting, which can't use extra plays. Flipping two Aces in one turn is a fair payoff, and recruiting is limited because it searches the deck.

**Energy-play triggers on the flip, not the interrupt.** Energy plays then only happen on your own turn. The Dock Foreman's damage and the Kitchen Poet's "this turn" bonus land on a turn where they matter and are easy to track. A face-down Ace isn't an Energy card, which matches it giving no stats.

**One interrupt Ace per opponent's turn.** Interrupts cost no action, so without this limit a player could play two Aces in one combat. Character abilities aren't counted: they carry their own cost (exhaust) and their own once-per-turn wording.

**Character interrupts pay by exhausting.** The rules don't require a cost. The writing guide recommends exhausting the Character, and the rules say a blocking Character can't be exhausted to pay for an ability. Without that rule, exhausting would be free after blocks, because blocking doesn't exhaust and exhausting doesn't remove a blocker. With it, the choice is block or use the ability. Characters ready only in their owner's Ready phase, so a Character that attacked on your turn stays exhausted through the opponent's turn and can neither block nor pay for an interrupt. Attacking or holding back becomes a real decision.

**Where the text goes in `docs/rules.md`:**
- **Bottom Row → Aces**: replace "only during your own Main phases" with "when its timing says", and point to Interrupts.
- **New section "Interrupts"**, after Combat Rules: the windows, defending player only, one Ace per opponent's turn, face down, flipping, Character abilities.
- **Combat Rules**: mark the two windows inline in steps 1 and 2 ("Interrupt window: …").
- **Turn Sequence**: Energy action bullet: "flipping a face-down Ace also uses this action". Replace "Aces are never played during your opponent's turn." with a pointer to Interrupts.
- **Key Terms**: add "Interrupt" and "Face-down Ace".
- **Quick Reference**: Actions list gains "or flip a face-down Ace". New Interrupts list of 3–4 lines. It must still fit on one screen.
- Frontmatter version goes to 1.7.0.

**Demo set** (`sets/demo/set.json`, 3.5.0 → 3.6.0; ids and names unchanged):

| Ace | Timing | Effect |
| --- | --- | --- |
| Barricade (Clubs) | After blockers are declared. | Your blocking Characters get +2 Defense until end of combat. |
| Hidden Shelter (Hearts) | When an opposing Character attacks. | Choose an attacking Character. Prevent all damage it would deal this combat. |
| Midnight Edition, Paper Stockpile | Your Main Phase. | Unchanged. |

Hidden Shelter's effect stays "prevent all damage" rather than removing the attacker. It still trades or blocks normally, so the card protects without wiping the attacker out. Barricade's +2 is limited by the stat cap of 6.

**Set-format docs:**
- `README.md` `timing` row lists the three timings and links to the rules' Interrupts section. A short "Designing interrupt Aces" subsection says interrupts cost no action, so their effects should be narrow: one combat, one Character, defensive or a combat trick, not card draw or extra plays.
- The README example and `docs/set-format/example/set.json`: Shoulder to Shoulder becomes "After blockers are declared." / "Your blocking Characters get +1 Defense until end of combat."
- `writing-characters.md` gains an "Interrupting abilities" section: name a window, pay by exhausting the Character, and add once-per-turn wording if the effect can repeat. Add a checklist line.

## Risks / Trade-offs

- [Blowouts: an attacker walks into an after-blocks trick and loses a Character] → Interrupt effects stay narrow, the cap limits Defense tricks, and the opponent knows all four of your Aces from the handshake.
- [Interrupts are close to free, so interrupt Aces may be stronger than Main-phase ones] → Balanced through card text, with guidance in the README. Playtest Barricade and Hidden Shelter before archiving.
- [Players forget a face-down Ace isn't an Energy card, for example for Union Dues' counts] → Stated in Key Terms, the Interrupts section and the spent-Ace bullet.
- [Third-party sets with other timing text, such as "Any time."] → The rules say only the three timings are recognised. Anything else is the players' agreement, as today. No validation is added (out of scope).
- [The demo set's content hash changes] → The same as earlier bumps: the bundled demo upgrade updates installed copies.

## Migration Plan

Ship the rules, demo set and docs together in one app release. No data needs migrating: saved decks refer to card ids, which don't change.
