---
version: 1.7.0
---

# Samizdat Rules

## Required Supplies

- 2 standard 54-card decks: 52 standard cards plus at least 1 Joker per player.
- 2 twenty-sided dice (D20), 1 per player, for tracking Leader HP.
- 8 six-sided dice (D6) per player, 2 for each of your Characters: one tracks its Attack and the other its Defense. A D6 can't show 0, so while a Character has 0 Attack, leave its Attack die off and track it with its Defense die alone.
- The Samizdat app installed on both players' phones.

Instead of dice, you can use the **Counters** in the app's Duel tab, with or without a duel in progress. They have a Leader HP counter that starts at 20, and an Attack/Defense counter for each suit that starts at 0/1. Each player uses the counters on their own phone.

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
3. **Prepare the playfield:** Each player places 1 Joker face-up as their Leader card, sets their D20 to 20, and places it on the Joker. Set any extra Joker aside. If you use the app's Counters instead, they reset to fresh values when the duel starts.
4. **Shuffle and cut:** Each player shuffles their remaining 52-card deck, then offers it to their opponent to cut.
5. **Decide who goes first:** Each player rolls their D20, and ties re-roll. The high roller chooses to go first or second.
6. **Opening hand:** Both players draw 7 cards.
7. **Mulligan:** If your opening hand has no face cards (J, Q, K), you may reveal it, shuffle it into your deck and draw a new 7. You may do this once, and you keep the new hand.
8. **First turn:** The player going first skips the Draw phase of their first turn. The other player draws as normal.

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
- **Stat cap:** a Character's total Attack and total Defense can't go above 6. Each total is the lesser of 6 and the sum of its base stat, its Energy and every other effect on it, worked out again whenever any of these change. Bonuses above 6 aren't lost: they stop counting only while the sum is above 6. For example, a Character with 6 Attack from Energy, whose Leader gives it +1 Attack, has 6 total Attack. If you recruit with one of its even Energy cards, the sum drops to 6 and its total Attack is still 6.
- **Tracking stats:** place 2 D6 on each Character, one showing its total Attack and one its total Defense, and update them as its stats change. While it has 0 Attack, leave the Attack die off and use the Defense die alone. Or use that suit's Attack/Defense counter in the app's Counters.
- A Character whose total Defense is 0 is **defeated immediately**, for example when it is summoned with 0 Defense and no Energy. No ability can prevent this defeat.

### Bottom Row: Energy (2–10 and Aces)

- **Even number cards (2, 4, 6, 8, 10):** +1 Attack to that suit's Character.
- **Odd number cards (3, 5, 7, 9):** +1 Defense to that suit's Character.
- **Aces (A):** Played from hand as a single-use event, **when its timing says**, with the effect shown on that suit's Ace in your deck. Most Aces are played in your own Main phases. An interrupt Ace is played on your opponent's turn instead (see Interrupts). Playing an Ace in your Main phase uses your Energy action and counts as playing an Energy card of its suit. Immediately after its effect resolves, place the Ace face up in the Energy row of its suit's column, where it gives **+1 Attack and +1 Defense** for the rest of the duel. A face-up spent Ace counts as an Energy card of its suit. An interrupt Ace goes face down instead, and gives nothing until you flip it (see Interrupts).

There is no discard pile and no decking out. Every non-Character card played stays in its column's Energy row. If your draw deck runs out, keep playing with your board and hand.

### Leader Zone (Joker)

Holds your D20, which tracks your Leader's HP (or track it on the Leader counter in the app's Counters), and applies your Leader's **leader ability** throughout the duel.

- Your Leader starts at 20 HP and **can't go above 20 HP**. Any HP it would regain beyond 20 is lost.
- Your Leader is **not one of your Characters**. When a card or rule refers to or counts "your Characters", it doesn't include your Leader.

## Key Terms

- **Exhaust:** turn a Character sideways (tap it). An exhausted Character can't attack or block.
- **Ready:** turn an exhausted Character upright again (untap it).
- **In play:** on your board.
- **HP:** your Leader's hit points, tracked on its D20 or the app's Leader counter.
- **Energy card:** any card in an Energy row: number cards and face-up spent Aces. A face-down Ace isn't an Energy card.
- **Interrupt:** an Ace or Character ability used on your opponent's turn, in one of the two interrupt windows of their Combat phase (see Interrupts).
- **Face-down Ace:** an interrupt Ace after use. It gives no stats until you flip it face up with your Energy action.

## Turn Sequence

Each turn you get two actions, and each is **once per turn across both Main phases**, not once per Main phase:

- **Energy action:** Place a number card from your hand in the Energy row of its suit's column. **Playing an Ace uses this action:** in a turn where you play an Ace, you can't also play a number card as Energy. **Recruiting also uses this action** (see Recruit, below), and so does **flipping a face-down Ace** (see Interrupts).
- **Character action:** Place a face card (J, Q, K) in its suit's column, to summon a new Character if the column is empty, or to upgrade the Character there (up to 3 face cards). A newly summoned Character has **summoning sickness** and can't attack until your next turn. Upgrading a Character doesn't give it summoning sickness again.

For example, if you play an Energy card in Main 1, you can't play another Energy card in Main 2. You can still take your Character action in either Main phase.

On your turn, first resolve any effects that happen "at the start of your turn". Then perform these steps in order:

1. **Ready phase:** Ready all of your exhausted Characters.
2. **Draw phase:** Draw 1 card from your deck, if it still has cards. The player going first skips this phase on their first turn.
3. **Main 1:** Take either or both of your actions, in any order.
4. **Combat phase:** Declare attacks with any of your un-exhausted Characters that don't have summoning sickness.
5. **Main 2:** Take whichever of your actions you didn't take in Main 1. A Character summoned in Main 2 has summoning sickness like any other and can't attack until your next turn.

An Ace whose timing is "Your Main Phase." can be played in either Main phase. Interrupt Aces are played only on your opponent's turn (see Interrupts).

### Recruit

Instead of playing an Energy card, you can use your Energy action to **Recruit**: trade 3 number cards for a face card from your deck. You can recruit only in your own Main phases. Extra Energy plays granted by an ability can't be used to recruit.

1. **Reveal 3 number cards (2–10)** to your opponent, from your hand, your Energy rows, or both. They must form one of these:
   - **3 of a kind:** 3 cards of the same rank. Search for a face card of any of their 3 suits.
   - **Straight:** 3 cards of the same suit with consecutive ranks. Search for a face card of any suit.
2. **Search your deck** for 1 face card (J, Q or K) of a suit the combination allows. Reveal it to your opponent and put it in your hand.
3. **Put the 3 revealed cards into your deck and shuffle it.**

For example, the 8♠ and 8♥ from your hand and the 8♣ from your Clubs Energy row make 3 of a kind, so you may take a Spades, Hearts or Clubs face card, but not a Diamonds one. The 3♦, 4♦ and 5♦ make a straight, so you may take a face card of any suit.

- **Only number cards.** Aces, spent Aces and face cards can't be used to recruit. A pair isn't enough, and a straight's cards must all share a suit.
- **Only face cards.** You can't search for an Ace or a number card.
- **No match:** you may recruit even if no matching face card is left in your deck. You find nothing, and the 3 cards still go into your deck.
- **Not an Energy play:** recruiting doesn't count as playing an Energy card, so abilities that happen "when you play an Energy card" don't trigger.
- **Cards from your Energy rows** stop giving their stats as soon as you take them.
- **Same turn:** you can summon or upgrade with the face card you found in the same turn, using your Character action. You can't recruit in a turn where you play an Ace or a number card as Energy, because all three use the Energy action.

## Combat Rules

**Combat** means your Combat phase. It uses attacker and blocker resolution:

1. **Declare attackers:** Exhaust the Characters you are attacking with. Every attack is aimed at the opposing Leader. Effects that happen when a Character attacks happen now. **Interrupt window:** the defending player may then use interrupts that happen "when an opposing Character attacks".
2. **Declare blockers:** The defending player may assign any of their un-exhausted Characters to block attackers. Each blocker blocks one attacker unless a card says otherwise, and several blockers may block the same attacker. Blocking doesn't exhaust a Character. An attacker with at least one blocker stays **blocked** for the rest of combat, even if all its blockers leave combat. **Interrupt window:** the defending player may then use interrupts that happen "after blockers are declared".
3. **Resolve damage:** All combat damage is dealt at the same time.
   - **Unblocked attackers** deal damage equal to their total Attack to the opposing Leader's HP.
   - **Blocked attackers** deal damage equal to their total Attack to their blockers, and each blocker deals damage equal to its total Attack to the attacker it blocks. A blocked attacker never deals damage to the Leader.
   - **Dividing damage:** An attacker with several blockers divides its damage among them as its player chooses. A Character blocking several attackers divides its damage among them the same way.
   - **Extra damage:** Some effects give a Character **extra damage**, which is added to the damage it deals. Extra damage isn't Attack: it isn't tracked on the Character's dice and the stat cap doesn't limit it. For example, an unblocked Character with 6 total Attack and 3 extra damage deals 9 damage to the opposing Leader. A Character that deals no damage, such as one with 0 total Attack, deals no extra damage. A Character that divides its damage adds its extra damage once, to one Character it deals damage to, chosen by its player.
4. **Defeat:** Damage stays on a Character until end of turn. A Character is defeated as soon as it has taken damage greater than or equal to its total Defense this turn. A Character with 0 Attack deals no damage, so a Character with 1 or more total Defense blocked by it isn't defeated. Shuffle only the defeated Character's face cards back into their owner's draw deck. The Energy cards and spent Aces in that column stay in play for the next Character summoned in that suit.

**How long effects last:**

- **Until end of combat:** until the current Combat phase ends.
- **Until end of turn:** until the current turn ends.
- **Until your next turn:** through your opponent's next turn, ending at the start of your next turn.

## Interrupts

An **interrupt** is an Ace or a Character ability used during your opponent's Combat phase, at one of two moments called **interrupt windows**:

- **When an opposing Character attacks:** after your opponent declares attackers, before blockers are declared.
- **After blockers are declared:** after blockers are declared, before damage is dealt.

Interrupts are used only in these two windows. You can't interrupt during your opponent's Main phases or at any other time.

- **Only the defending player interrupts.** Interrupts are used only during your opponent's turn, never your own, so your opponent can't respond to your interrupt. If you use several interrupts in one window, you choose their order.
- **An Ace's timing decides when it's played.** An Ace whose timing names an interrupt window, such as "After blockers are declared.", is an **interrupt Ace**: you play it only in that window, never in your own Main phase. An Ace with the timing "Your Main Phase.", or no timing, is played only in your own Main phases.
- **One interrupt Ace per opponent's turn.** You can play at most one interrupt Ace during each of your opponent's turns.
- **No action cost.** Playing an interrupt Ace doesn't use your Energy action or your Character action, on either player's turn. It doesn't count as playing an Energy card.
- **Face down after use.** Immediately after an interrupt Ace's effect resolves, place it **face down** in the Energy row of its suit's column. A face-down Ace gives no stats and isn't an Energy card. If the Character in its column is defeated, the face-down Ace stays in the Energy row, like other Energy cards.
- **Flipping.** In any of your own Main phases, you may use your Energy action, or an extra Energy play granted by an ability, to flip one face-down Ace face up. It becomes a spent Ace: it gives **+1 Attack and +1 Defense** and counts as an Energy card of its suit. Flipping counts as playing an Energy card of its suit. Flipping is optional, and an Ace you never flip stays face down.
- **Interrupting Character abilities.** A Character ability that names an interrupt window is used only in that window, on your opponent's turn. A blocking Character can't be exhausted to pay for an ability. The one-interrupt-Ace limit doesn't apply to Character abilities.

For example, your opponent attacks with two Characters and you block one with your Clubs Character. After blockers are declared, you play Barricade, an interrupt Ace, and your blocker gets +2 Defense until end of combat. Barricade goes face down in your Clubs Energy row. On your next turn, you may use your Energy action to flip it face up, and your Clubs Character then gets +1 Attack and +1 Defense from it.

## Winning & Post-Duel Ledger Sync

- **Victory:** The first player to reduce the opposing Leader from 20 HP to 0 HP wins the duel.
- **Settlement:** The winner records the result in the app, and the two phones exchange signed confirmations by QR code.
- **Offline ledger:** Both phones add the signed duel record to their local ledger. No internet connection is needed.

## Quick Reference

**Your turn, in order** (start-of-turn effects first)**:**

1. **Ready:** Ready your Characters.
2. **Draw:** Draw 1 card. The first player skips this on their first turn.
3. **Main 1:** Take either or both actions.
4. **Combat:** Attack with un-exhausted Characters without summoning sickness.
5. **Main 2:** Take any action you didn't take in Main 1.

**Actions, once each per turn across both Main phases:**

- **1 Energy action:** a number card, *or* a Main-phase Ace, *or* flipping a face-down Ace.
- **1 Character action:** summon a Character or upgrade one (up to 3 face cards).

**Recruit:** uses your Energy action. Reveal 3 of a kind (take a face card of one of their suits) or a same-suit straight of 3 (take a face card of any suit), number cards only, from hand or Energy rows. Search, then shuffle the 3 cards into your deck.

**Interrupts:** only on your opponent's turn, in two windows: when an opposing Character attacks, and after blockers are declared. At most 1 interrupt Ace per opponent's turn. It costs no action, then goes face down (no stats) until you flip it with your Energy action. A blocking Character can't exhaust to pay for an ability.

**Energy:** Even card +1 Attack. Odd card +1 Defense. Face-up spent Ace +1 Attack and +1 Defense.

**Stats:** No stats on the card means 0 Attack / 1 Defense. Total Attack and total Defense can't go above 6. Total Defense 0 means defeated at once.

**Combat:**

- Unblocked: total Attack goes to the opposing Leader.
- Blocked: attacker and blockers trade total Attack at the same time. A blocked attacker never hits the Leader.
- Several blockers, or one blocker on several attackers: its player divides the damage.
- Extra damage is added to the damage a Character deals. It isn't Attack and isn't limited by the cap of 6. No damage dealt means no extra damage.
- Damage lasts until end of turn. Defeated when damage ≥ total Defense. Its face cards shuffle back into the deck; its Energy stays.

**Leader:** Starts at 20 HP, never above 20. Not one of your Characters.

**Win:** Reduce the opposing Leader to 0 HP.
