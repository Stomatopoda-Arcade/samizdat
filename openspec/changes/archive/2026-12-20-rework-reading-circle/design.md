# Design

## Context

The motivation is in proposal.md. These are the constraints that shape the two cards:

- You get one Energy action per turn. Playing a number card, playing a Main-phase Ace and flipping a face-down Ace all count as playing an Energy card of that suit. Playing an interrupt Ace and recruiting don't count.
- A Character's total Attack and total Defense are capped at 6. A 0/1 Character reaches 6/6 from its own suit's Energy alone.
- Your Leader can't go above 20 HP, so HP regained above 20 is lost.
- `writing-characters.md` already describes the "Replacing Energy" pattern, using the Dock Foreman (2/3) as its example. It also says base stats should appear on one or two Characters per set at most, and that `pack.test.ts` requires fewer than half of the demo Characters to have them.

## Goals / Non-Goals

**Goals:**
- Healing from the Reading Circle costs the player a choice: an Energy action spent on Hearts.
- Hearts Energy pays off once on the Reading Circle, not twice (stats and healing).
- The Letter Writer shows a column-based ("lanes") ability that needs no new rule or keyword.

**Non-Goals:**
- Defining adjacency between columns or a "lane" term in the rules.
- Changing the Dock Foreman, the Porter or any other card to match.

## Decisions

### Reading Circle replaces Energy, at 1/4

**Choice:** Reading Circle becomes a Replacing Energy Character with base stats of 1 Attack and 4 Defense. Its tier text follows the Dock Foreman's wording, with HP regained in place of damage dealt.

**Why replace Energy:** With the new trigger alone, each Hearts Energy card would both heal the Leader and grow the Reading Circle's stats. The Dock Foreman avoids this by giving up its stat growth. Using the same rule makes the pattern consistent: on these cards, Energy powers the ability, not the body. It also keeps late Hearts Energy useful after the column would otherwise be at the cap.

**Why 1/4 and not the Foreman's 2/3:** Healing is worth less than damage. It is wasted at 20 HP and doesn't move the Leader race forward by itself. A defensive line suits a Hearts card that protects the Leader. Four Defense survives most early attackers, and 1 Attack means it can't be ignored as a blocker. The total stats (5) are the same as the Foreman's, so neither card starts out ahead on stats alone.

**Alternatives considered:**
- *Keep the start-of-turn trigger and the normal stat growth.* Rejected because it costs the player no choice (see proposal).
- *Use the new trigger but keep stats from Energy (0/1 base).* This is simpler, and still a nerf compared with today. Rejected because Energy pays twice and it breaks with the Foreman pattern.
- *2/3, like the Foreman.* Acceptable. 1/4 is preferred for the reasons above, and is easy to change after playtesting.

### Letter Writer triggers on the *other* columns

**Choice:** "When you play an Energy card in a column other than the Letter Writer's, the Character in that column deals 1 extra damage until end of turn." Tiers add +1 each (2 and 3 in total). The Letter Writer keeps its default 0/1 base stats and grows from Hearts Energy as normal.

**Why:**
- **No double payoff:** Hearts Energy grows the Letter Writer, and Energy in any other column triggers its ability, so no single card pays twice. This avoids giving the example set a second base-stat Character.
- **A real choice between columns:** each turn, the player chooses between growing the Letter Writer and boosting the Character in another column. That is the column-based ("lanes") play the user asked for.
- **Follows the guide:** extra damage still matters at 6/6, it is bounded by one Energy action a turn, and it counts only cards on the table.
- **No new terms:** "a column other than the Letter Writer's" relies only on columns, which the rules already define.

**Edge cases the wording settles (no rules text needed):**
- If no Character is in that column, nothing happens.
- A Character with 0 Attack deals no damage, so it deals no extra damage either. This is already in the rules.
- Recruiting and interrupt Aces don't trigger it. Main-phase Aces and flips do.

**Alternatives considered:**
- *"Characters next to the Letter Writer's column get +1 Defense."* Rejected for two reasons. It needs a definition of adjacent columns, and it is a flat stat bonus. The example set already has two of those (Lamplighter, Pawnbroker), and the guide says to keep them to one or two.
- *Give the Letter Writer +1 Attack until end of turn, triggered from other columns.* Rejected: the cap wastes it on a full column, where extra damage isn't wasted.
- *Have the Letter Writer itself deal the extra damage.* Rejected: the column-based identity is that the letter reaches another column. Putting the damage there also keeps the Letter Writer from becoming a must-answer attacker.

### Demo set version 3.7.0

A minor bump, because card text changes and no format change is involved. The bundled-demo upgrade rule in `set-import` then replaces installed copies at launch.

## Risks / Trade-offs

- [1/4 with healing could be too sturdy, and stall duels] → The heal is at most 3 HP a turn, and only on turns the player puts Energy into Hearts. Reduce it to 1/3 if playtests stall.
- [The Letter Writer at Tier 3 adds +3 damage to a large Character every turn] → It costs the Energy action, and the Letter Writer needs three Hearts face cards. That matches the Street Crier's ceiling. Playtest it, and fall back to "once per turn, +1 extra damage per tier" wording if it proves too strong.
- [Phones on demo 3.6.0 and 3.7.0 can't duel each other] → This is expected for every demo update. Both phones upgrade at their next launch.

## Migration Plan

Players don't need to do anything. Installed demo sets upgrade at launch. Decks that use the Reading Circle keep their card id (`reading-circle`) and stay valid. To roll back, revert the commit and bump the version again (3.7.1 or later) so that the old text replaces 3.7.0 for players who have already upgraded.
