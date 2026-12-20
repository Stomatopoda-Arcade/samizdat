# Writing Character cards

These are suggestions, not requirements. The app accepts any Character that meets the
[set format](README.md), and you can write whatever you like. But Samizdat is played with
ordinary playing cards, so nothing on the table reminds players what a Character does: everything
beyond the cards themselves has to be remembered or looked up in the app. The guidance below keeps
a set easy to learn and play from memory. The bundled demo set, Underground Press
(`sets/demo/set.json`), follows it.

## Start Characters at 0/1

Leave out `baseAttack` and `baseDefense` for most Characters, so they use the default **0 Attack,
1 Defense**. A Character's stats then come only from what players can see: the Energy cards in its
column (even cards +1 Attack, odd cards +1 Defense, spent Aces +1/+1).

- **Give base stats only as an exception,** and keep exceptions rare: at most one or two per set.
  Players remember a few exceptions as part of a Character's identity; a different stat line on
  every card is something they have to look up.
- **Use base stats when a Character's ability replaces what Energy does for it** (see
  [Replacing Energy](#replacing-energy)). Without Energy bonuses it needs stats of its own.
- **Never start a Character at 0 Defense.** The rules defeat a Character with 0 total Defense
  as soon as it is summoned, so the format rejects a `baseDefense` below 1.
- **Keep base stats at 6 or less.** The rules cap total Attack and total Defense at 6, so the
  format rejects a base stat above 6.

## Prefer extra damage to stat bonuses

A Character's total Attack and total Defense can't go above 6, so two dice are always enough to
track it. Energy alone already reaches that cap: a 0/1 Character with every card of its suit in
its column has five even cards and the Ace (6 Attack), and its base 1 plus four odd cards and the
Ace (6 Defense). A flat bonus such as "+1 Attack" or "+1 Defense" helps early on but does nothing
once a column is full, so a Tier 3 stat bonus is often wasted.

Instead, write abilities that still matter at 6/6:

- **Extra damage.** Extra damage is added to the damage a Character deals. It isn't Attack, it
  isn't tracked on the dice and the cap doesn't limit it: a Character with 6 Attack and 3 extra
  damage deals 9. A Character that deals no damage, such as one with 0 Attack, deals no extra
  damage. The demo set's Street Crier and Kitchen Poet use it, and the example set's Letter Writer
  gives it to the Character in another column when you play Energy there.
- **Damage prevention,** such as the demo set's Paper Smuggler: "Prevent the first 1 damage dealt
  to the Paper Smuggler each turn."
- **Card draw and Leader HP,** such as the Night Courier and the Reading Circle.

A stat bonus is still fine on a Character meant to be strong early, and limited by a condition
players can see, like the demo set's Typesetter ("while it is not exhausted") and Ink Chemist
("while you have a Spades Character in play"). Keep these to one or two per set.

## One ability, three tiers

Give each Character **one ability**, and make its three tiers the same effect at increasing
strength, instead of three unrelated abilities. A player who knows a Character's Tier 1 then knows
the whole card.

The rules make tiers cumulative: a Character with two face cards has its Tier 1 **and** Tier 2
abilities active. So write Tier 2 and Tier 3 as top-ups of **+1 each**, and give the running
total in brackets so nobody has to add it up:

| Tier | Text |
| --- | --- |
| Tier 1 | Energy cards in the Reading Circle's column, odd or even, don't change its Attack or Defense. Instead, when you play an Energy card in Hearts, your Leader regains 1 HP. |
| Tier 2 | When you play an Energy card in Hearts, your Leader regains another 1 HP (2 in total). |
| Tier 3 | When you play an Energy card in Hearts, your Leader regains another 1 HP (3 in total). |

- **Keep each step to +1.** Doubling per tier, or bigger jumps, makes fully upgraded Characters
  overpowered.
- **Name the tiers after the ability:** "Pass It On", "Pass It On II", "Pass It On III".
- **Choose effects that scale with a number:** extra damage, damage prevented, damage to the
  opposing Leader, HP regained, cards drawn. Stat bonuses scale too, but the cap of 6 limits them
  (see [Prefer extra damage to stat bonuses](#prefer-extra-damage-to-stat-bonuses)).
  Effects that are on or off ("can't be blocked", "ready another Character when summoned") don't
  have a natural Tier 2 or 3; save them for Leader abilities or Aces.
- **Count things players can see:** Energy cards in a column, Characters in play, exhausted
  Characters, the Leader's HP. Avoid counting cards in hand or anything hidden.

## Replacing Energy

A Character can be the exception whose ability changes what Energy does in its column. Make the
replacement complete and easy to state: Energy cards in its column, odd or even, no longer change
its Attack or Defense, and do something else instead. Give it base stats in exchange.

For example, the demo set's Dock Foreman starts at **2/3**:

| Tier | Text |
| --- | --- |
| Tier 1 | Energy cards in the Dock Foreman's column, odd or even, don't change its Attack or Defense. Instead, when you play an Energy card in Clubs, deal 1 damage to the opposing Leader. |
| Tier 2 | When you play an Energy card in Clubs, deal another 1 damage to the opposing Leader (2 in total). |
| Tier 3 | When you play an Energy card in Clubs, deal another 1 damage to the opposing Leader (3 in total). |

The demo set's Reading Circle uses the same pattern for healing: it starts at **1/4**, and when
you play an Energy card in Hearts, your Leader regains 1 HP (up to 3 at Tier 3).

- **Trigger on playing Energy, not on the Energy already in the column.** You play at most one
  Energy card a turn, so the effect stays bounded. An effect that counts every Energy card in the
  column grows all duel and quickly becomes overpowered.
- **Remember that Aces count:** playing an Ace in your Main phase, or flipping a face-down
  interrupt Ace, counts as playing an Energy card of its suit, and a face-up spent Ace is an Energy
  card. Playing an interrupt Ace doesn't count, and a face-down Ace isn't an Energy card.

## Interrupting abilities

A Character ability can be used on the opponent's turn by naming one of the two interrupt windows
from the rules: "When an opposing Character attacks" or "After blockers are declared". For
example:

| Tier | Text |
| --- | --- |
| Tier 1 | After blockers are declared, you may exhaust this Character. If you do, prevent the first 1 damage dealt to your Leader this combat. |

- **Pay by exhausting the Character.** Interrupting abilities don't use an action, so give them a
  cost. Exhausting is the natural one: a blocking Character can't be exhausted to pay for an
  ability, and a Character that attacked on its owner's turn is still exhausted, so each use means
  giving up a block or an attack.
- **Add once-per-turn wording if the effect could repeat.** An ability with no cost, or one that
  triggers on every attacker, needs "Once per turn" to stay bounded.
- **The one-Ace limit doesn't apply.** A player can use an interrupting ability and an interrupt
  Ace in the same turn, so check the two together when a set has both.

## Checklist

- Most Characters use the default 0/1; base stats are a rare exception, at most 6, and Defense is
  never 0.
- Abilities favour extra damage and other effects that still matter at 6/6; flat stat bonuses are
  kept to one or two per set.
- Each Character has one ability whose tiers add +1 each, with totals in brackets.
- Tiers are named after the ability, with II and III.
- Abilities count only what is visible on the table.
- A Character that replaces Energy does so completely, has base stats, and triggers when Energy is
  played.
- An interrupting ability names one of the two interrupt windows, is paid for by exhausting the
  Character, and says "Once per turn" if it could repeat.
