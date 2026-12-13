---
version: 1.0.0
---

# Samizdat Rules

## Required Supplies

- 2 standard 54-card decks: 52 standard cards plus at least 1 Joker per player.
- 2 twenty-sided dice (D20), for tracking Leader health.
- The Samizdat app installed on both players' phones.

## Decks

Each player brings a **deck**, built in the app's Decks tab. A deck tells you what the cards in your physical deck do:

- **1 Leader:** any Character, from any suit. Your Joker stands in for it.
- **1 Character per suit** (♠ Spades, ♥ Hearts, ♦ Diamonds, ♣ Clubs). That suit's face cards (J, Q, K) stand in for it.
- **1 Ace per suit.** That suit's Ace stands in for it.

Decks are **singleton**: no Character may appear in a deck more than once, and that includes the Leader. A Character used as your Leader can't also be one of your suit Characters.

The **Leader** contributes only its **leader ability**. Its Tier 1, Tier 2 and Tier 3 abilities and its base stats are not used.

**Free play:** each deck uses cards from a **single set**, from any universe. You and your opponent may use different sets. Only a complete single-set deck, with all nine cards installed, can be used in a duel. The Decks tab still saves decks that mix sets, but they can't be taken into a duel.

## Pre-Duel Handshake & Setup

1. **Loadout selection:** In the app, each player chooses the deck they will play.
2. **QR scan:** Players scan each other's QR codes to lock in the duel. The app checks that both phones have the same content for every set the two decks use (it compares set content hashes), and shows the opponent's Leader ability and suit abilities on screen.
3. **Prepare the playfield:** Each player places 1 Joker face-up as their Leader card, sets their D20 to 20, and places it on the Joker. Set any extra Joker aside.
4. **Shuffle and cut:** Each player shuffles their remaining 52-card deck, then offers it to their opponent to cut.
5. **Opening hand:** Decide who goes first. Both players draw 6 cards.
   - **Player 1 (first turn):** May attack on turn 1, subject to summoning sickness.
   - **Player 2 (second turn):** Draws 1 additional card (7 in total) at the start of their first turn.

## Playfield Layout & Card Roles

Each player's board has 1 **Leader Zone** and a grid of 2 rows × 4 columns, one column per suit (♠ Spades, ♥ Hearts, ♦ Diamonds, ♣ Clubs).

### Top Row: Characters (J, Q, K)

- Playing the first face card of a suit places that suit's Character into its column.
- Playing a second or third face card of the same suit stacks it under that Character, upgrading its active ability tier:
  - **1 face card:** Tier 1 ability active.
  - **2 face cards:** Tier 1 and Tier 2 abilities active.
  - **3 face cards:** Tier 1, Tier 2 and Tier 3 abilities active.

### Character Stats

- Each Character has a **base Attack** and **base Defense**, set on its card. A card that gives no stats has **0 Attack and 1 Defense**.
- A Character's **total Attack** and **total Defense** are its base stats plus the Energy in its column.
- A Character whose total Defense is 0 is **defeated immediately**, for example when it is summoned with 0 Defense and no Energy.

### Bottom Row: Energy (2–10 and Aces)

- **Even number cards (2, 4, 6, 8, 10):** +1 Attack to that suit's Character.
- **Odd number cards (3, 5, 7, 9):** +1 Defense to that suit's Character.
- **Aces (A):** Played from hand as a single-use event, with the effect and timing shown on that suit's Ace in your deck. Immediately after its effect resolves, place the Ace in the Energy row of its suit's column, where it gives **+1 Attack and +1 Defense** for the rest of the duel.

There is no discard pile and no decking out. Every non-Character card played stays in its column's Energy row. If your draw deck runs out, keep playing with your board and hand.

### Leader Zone (Joker)

Holds your 20-HP die, and applies your Leader's **leader ability** throughout the duel.

## Turn Sequence

On your turn, perform these steps in order:

1. **Ready phase:** Un-exhaust (untap) all of your exhausted Characters.
2. **Draw phase:** Draw 1 card from your deck, if it still has cards.
3. **Main phase:** You may do each of the following once per turn, in any order:
   - **Play 1 Energy card:** Place a number card from your hand in the Energy row of its suit's column. **Playing an Ace uses this play:** in a turn where you play an Ace, you can't also play a number card as Energy.
   - **Play 1 Character or upgrade:** Place a face card (J, Q, K) in its suit's column, to summon a new Character if the column is empty, or to upgrade the Character there (up to 3 face cards). A newly summoned Character has **summoning sickness** and can't attack until your next turn. Upgrading a Character doesn't give it summoning sickness again.
4. **Combat phase:** Declare attacks with any of your un-exhausted Characters that don't have summoning sickness.

## Combat Rules

Combat uses attacker and blocker resolution:

1. **Declare attackers:** Exhaust (tap) the Characters you are attacking with. Every attack is aimed at the opposing Leader.
2. **Declare blockers:** The defending player may assign any of their un-exhausted Characters to block attackers, one-on-one or several blockers on one attacker. Blocking doesn't exhaust a Character.
3. **Resolve damage:**
   - **Unblocked attackers** deal damage equal to their total Attack to the opposing Leader's D20.
   - **Blocked attackers** and their blockers deal damage equal to their total Attack to each other at the same time.
4. **Defeat:** A Character is defeated when it takes damage greater than or equal to its total Defense in a single combat. A Character with 0 Attack deals no damage, so a Character with 1 or more total Defense blocked by it isn't defeated. Shuffle only the defeated Character's face cards back into their owner's draw deck. The Energy cards and spent Aces in that column stay in play for the next Character summoned in that suit.

## Winning & Post-Duel Ledger Sync

- **Victory:** The first player to reduce the opposing Leader from 20 HP to 0 HP wins the duel.
- **Settlement:** The winner records the result in the app, and the two phones exchange signed confirmations by QR code.
- **Offline ledger:** Both phones add the signed duel record to their local ledger. No internet connection is needed.

## Quick Reference

**Your turn, in order:**

1. **Ready:** Un-exhaust your Characters.
2. **Draw:** Draw 1 card.
3. **Main:** Once each per turn, in any order:
   - **1 Energy play:** a number card, *or* an Ace.
   - **1 Character play:** summon a Character or upgrade one (up to 3 face cards).
4. **Combat:** Attack with un-exhausted Characters without summoning sickness.

**Energy:** Even card +1 Attack. Odd card +1 Defense. Spent Ace +1 Attack and +1 Defense.

**Stats:** No stats on the card means 0 Attack / 1 Defense. Total Defense 0 means defeated at once.

**Combat:**

- Unblocked: total Attack goes to the opposing Leader.
- Blocked: attacker and blockers trade total Attack at the same time.
- Defeated when damage ≥ total Defense. Its face cards shuffle back into the deck; its Energy stays.

**Win:** Reduce the opposing Leader to 0 HP.
