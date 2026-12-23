# rules-reference Specification

## Purpose

Makes the complete Samizdat game rules available inside the app, offline, so players can settle questions at the table without other material.

## Requirements

### Requirement: Bundled rules
The Rules tab SHALL display the complete Samizdat rules bundled with the app, readable with no network connection, and SHALL show the rules version.

#### Scenario: Offline rules
- **WHEN** the user opens the Rules tab in airplane mode
- **THEN** the full rules and their version are shown

### Requirement: Rules navigation
The Rules tab SHALL provide a table of contents of the rules' sections, and selecting an entry SHALL show that section.

#### Scenario: Jump to combat
- **WHEN** the user selects "Combat Rules" in the table of contents
- **THEN** the Combat Rules section is shown

### Requirement: Turn quick reference
The Rules tab SHALL provide a quick reference summarizing the turn sequence (Ready, Draw, Main 1, Combat, Main 2, with the once-per-turn actions shared across both Main phases) and combat resolution in a single screen.

#### Scenario: Open quick reference
- **WHEN** the user opens the quick reference
- **THEN** the turn phases and their once-per-turn limits are shown on one screen

#### Scenario: Both Main phases shown
- **WHEN** the user opens the quick reference
- **THEN** it shows Main 1 before Combat and Main 2 after Combat

#### Scenario: Actions named in the quick reference
- **WHEN** the user opens the quick reference
- **THEN** it lists 1 Energy action and 1 Character action, and doesn't call them plays

#### Scenario: Recruit in the quick reference
- **WHEN** the user opens the quick reference
- **THEN** it lists Recruit as a use of the Energy action, with 3 of a kind and a same-suit straight of 3 as the combinations that qualify

#### Scenario: Stat cap in the quick reference
- **WHEN** the user opens the quick reference
- **THEN** it states that total Attack and total Defense can't go above 6, and that extra damage isn't Attack and isn't limited by the cap

#### Scenario: Interrupts in the quick reference
- **WHEN** the user opens the quick reference
- **THEN** it names the two interrupt windows and states that only the defending player interrupts, at most one Ace per opponent's turn, and that an interrupt Ace goes face down and is flipped later with an Energy action

### Requirement: Two Main phases
The bundled rules SHALL state that a turn is Ready, Draw, Main 1, Combat, Main 2; that the Energy action and the Character action are each once per turn in total, taken in either Main phase; that a Character summoned in Main 2 has summoning sickness; and that Ace timing "Your Main Phase." means either Main phase.

#### Scenario: Turn order
- **WHEN** a player looks up the turn sequence
- **THEN** the rules list Ready, Draw, Main 1, Combat and Main 2 in that order

#### Scenario: Plays shared across Main phases
- **WHEN** a player who played an Energy card in Main 1 looks up whether they can play another Energy card in Main 2
- **THEN** the rules state they can't, because the Energy action is once per turn across both Main phases

#### Scenario: Summoning after combat
- **WHEN** a player looks up whether a Character summoned in Main 2 can attack
- **THEN** the rules state it has summoning sickness and can't attack until their next turn

#### Scenario: Ace timing
- **WHEN** a player looks up when an Ace with timing "Your Main Phase." can be played
- **THEN** the rules state it can be played in either Main phase

### Requirement: Agreed rules clarifications
The bundled rules SHALL state that: an Ace is played when its timing says; a Main-phase Ace uses that turn's Energy action; a deck is one Leader, one Character per suit and one Ace per suit with no Character repeated, Leader included; the Leader contributes only its leader ability; players show each other their decks before a duel; in free play each deck uses cards from a single set, from any universe, and the two players' sets may differ.

#### Scenario: Ace timing question
- **WHEN** a player looks up whether a Main-phase Ace and an Energy card can both be played in one turn
- **THEN** the rules state that playing an Ace in your Main phase uses that turn's Energy action

#### Scenario: No Aces on the opponent's turn
- **WHEN** a player looks up whether they can play an Ace with timing "Your Main Phase." during their opponent's turn
- **THEN** the rules state they can't, because its timing names your Main phase

#### Scenario: Free play deck sets
- **WHEN** a player looks up which cards a free-play duel deck may use
- **THEN** the rules state that all of a deck's cards come from one set, of any universe, and that the opponent may use a different set

### Requirement: Character stats and defeat
The bundled rules SHALL state that Character base Attack/Defense is set per card and defaults to 0 Attack / 1 Defense; that a Character whose total Defense is 0 is defeated immediately; and that otherwise a Character is defeated when it has taken damage greater than or equal to its total Defense this turn.

#### Scenario: Default stats
- **WHEN** a player looks up a Character's stats when its card gives none
- **THEN** the rules state it has 0 Attack and 1 Defense

#### Scenario: Zero-Defense Character
- **WHEN** a player looks up what happens to a Character summoned with 0 total Defense
- **THEN** the rules state it is defeated immediately

#### Scenario: Zero damage
- **WHEN** a Character with 1 or more total Defense is blocked by a Character with 0 Attack
- **THEN** the rules state it takes no damage and is not defeated

### Requirement: Character stat cap
The bundled rules SHALL state that a Character's total Attack and total Defense can't go above 6. Each total SHALL be the lesser of 6 and the sum of its base stat, its Energy and every other effect, recalculated whenever any of these change, so bonuses above 6 aren't lost while they last.

#### Scenario: Full column plus a Leader bonus
- **WHEN** a player looks up the total Attack of a Character with 6 Attack from Energy while their Leader gives their Characters +1 Attack
- **THEN** the rules state its total Attack is 6

#### Scenario: Losing Energy above the cap
- **WHEN** a player looks up the total Attack of that Character after they recruit with one of its even Energy cards
- **THEN** the rules state its total Attack is still 6, because the sum is now 6

#### Scenario: Defense above the cap
- **WHEN** a player looks up whether a Character with 6 total Defense survives 6 damage, while an effect gives it +2 Defense
- **THEN** the rules state it is defeated, because its total Defense is 6

### Requirement: Extra damage
The bundled rules SHALL define extra damage as damage an effect adds to the damage a Character deals. Extra damage SHALL NOT be Attack, SHALL NOT be tracked on the Character's dice and SHALL NOT be limited by the stat cap.

#### Scenario: Extra damage above the cap
- **WHEN** a player looks up how much damage an unblocked Character with 6 total Attack and 3 extra damage deals to the opposing Leader
- **THEN** the rules state it deals 9 damage

#### Scenario: Extra damage defeats a blocker
- **WHEN** a player looks up whether a Character with 6 total Defense is defeated by an attacker with 5 total Attack and 1 extra damage against it
- **THEN** the rules state it takes 6 damage and is defeated

### Requirement: No extra damage without damage
The bundled rules SHALL state that a Character that deals no damage, such as one with 0 total Attack, deals no extra damage.

#### Scenario: Zero Attack with extra damage
- **WHEN** a player looks up how much damage a Character with 0 total Attack and 2 extra damage deals
- **THEN** the rules state it deals no damage

### Requirement: Dividing extra damage
The bundled rules SHALL state that a Character that divides its damage among several Characters adds its extra damage once, to one of them its player chooses.

#### Scenario: Attacker with two blockers
- **WHEN** a player looks up how an attacker with 3 total Attack and 1 extra damage, blocked by two Characters, deals damage
- **THEN** the rules state its player divides the 3 damage between the blockers and adds the 1 extra damage to one of them

### Requirement: Energy card stats
The bundled rules SHALL state that even Energy cards (2, 4, 6, 8, 10) give +1 Attack and odd Energy cards (3, 5, 7, 9) give +1 Defense to their suit's Character, and that an Ace placed in the Energy row gives +1 Attack and +1 Defense.

#### Scenario: Even card
- **WHEN** a player looks up what a 6 played as Energy gives
- **THEN** the rules state it gives +1 Attack

#### Scenario: Odd card
- **WHEN** a player looks up what a 7 played as Energy gives
- **THEN** the rules state it gives +1 Defense

### Requirement: Leader HP cap
The bundled rules SHALL state that a Leader can't have more than 20 HP, and that HP gained beyond 20 is lost.

#### Scenario: Healing at full HP
- **WHEN** a player looks up what happens when their Leader at 20 HP regains 1 HP
- **THEN** the rules state the Leader stays at 20 HP

### Requirement: Leader is not a board Character
The bundled rules SHALL state that when a card or rule refers to or counts "your Characters", it doesn't include your Leader.

#### Scenario: Counting Characters
- **WHEN** a player with a Leader and two Characters in play looks up whether they have three or more Characters
- **THEN** the rules state they have two, because the Leader isn't counted

### Requirement: Blocking assignments
The bundled rules SHALL state that each blocker blocks one attacker unless a card says otherwise; that damage is divided as its player chooses when an attacker has several blockers or a blocker blocks several attackers; and that a blocked attacker deals no damage to the opposing Leader even if all its blockers leave combat.

#### Scenario: Several blockers
- **WHEN** a player looks up how a 3-Attack attacker blocked by two Characters deals damage
- **THEN** the rules state its player divides the 3 damage between the blockers as they choose

#### Scenario: Blocker removed
- **WHEN** a player looks up whether an attacker whose only blocker left combat damages the Leader
- **THEN** the rules state it stays blocked and deals no damage to the Leader

### Requirement: Damage and effect durations
The bundled rules SHALL state that "combat" means the Combat phase; that damage on a Character lasts until end of turn and the Character is defeated when that damage is at least its total Defense; and what "until end of combat", "until end of turn" and "until your next turn" mean.

#### Scenario: Damage wears off
- **WHEN** a player looks up whether damage on a surviving Character carries into the next turn
- **THEN** the rules state that damage is removed at end of turn

#### Scenario: Until your next turn
- **WHEN** a player looks up how long an effect lasting "until your next turn" applies
- **THEN** the rules state it lasts through the opponent's turn and ends at the start of your next turn

### Requirement: Spent Aces are Energy cards
The bundled rules SHALL state that a face-up Ace in the Energy row counts as an Energy card of its suit, that playing an Ace in your Main phase counts as playing an Energy card of its suit, and that playing an interrupt Ace doesn't. A face-down Ace SHALL NOT count as an Energy card.

#### Scenario: Counting Energy cards
- **WHEN** a player looks up whether a spent Ace counts for "each Diamonds Energy card"
- **THEN** the rules state it does

#### Scenario: Face-down Ace not counted
- **WHEN** a player looks up whether a face-down Ace counts for "each Diamonds Energy card"
- **THEN** the rules state it doesn't, until it is flipped face up

#### Scenario: Interrupt play is not an Energy play
- **WHEN** a player with an ability that triggers "when you play an Energy card in Clubs" plays a Clubs interrupt Ace on their opponent's turn
- **THEN** the rules state the ability doesn't trigger

### Requirement: Start of turn timing
The bundled rules SHALL state that effects that happen "at the start of your turn" happen before the Ready phase.

#### Scenario: Start of turn draw
- **WHEN** a player looks up whether a start-of-turn draw happens before the Draw phase
- **THEN** the rules state start-of-turn effects happen before the Ready phase, so before the Draw phase

### Requirement: Zero Defense is final
The bundled rules SHALL state that a Character with 0 total Defense is defeated immediately and that no ability can prevent that defeat.

#### Scenario: Replacement effect at 0 Defense
- **WHEN** a player looks up whether an ability that replaces being defeated saves a Character with 0 total Defense
- **THEN** the rules state it doesn't, and the Character is defeated

### Requirement: App and paper treated equally
The bundled rules SHALL read correctly whether players use the app or printed material. They SHALL mention the app only where players need a tool (card text and recording the result), and each mention SHALL give the paper alternative alongside it.

#### Scenario: Playing from printouts
- **WHEN** a player without the app reads the printed rules
- **THEN** every step can be followed with the cards, dice and printed card text

### Requirement: Dice for tracking
The bundled rules SHALL list, in What You Need, one D20 per player for Leader HP and eight D6 per player, two per Character, for its Attack and Defense. They SHALL state that a Character with 0 Attack can be tracked with its Defense die alone.

#### Scenario: Checking supplies
- **WHEN** a player reads What You Need
- **THEN** it lists 1 D20 per player for Leader HP and 8 D6 per player, 2 for each Character's Attack and Defense

#### Scenario: Tracking a Character's stats
- **WHEN** a player looks up how to track a Character's total Attack and Defense
- **THEN** the rules state they place 2 D6 on the Character, one for each total

#### Scenario: Tracking 0 Attack
- **WHEN** a player looks up how to show 0 Attack, which a D6 can't show
- **THEN** the rules state they can leave the Attack die off and track the Character with its Defense die alone

### Requirement: Deciding who goes first
The bundled rules SHALL state that each player rolls their D20, that ties are re-rolled, and that the high roller chooses whether to go first or second.

#### Scenario: Choosing turn order
- **WHEN** a player looks up how to decide who goes first
- **THEN** the rules state that both players roll a D20, re-roll ties, and the high roller chooses to go first or second

### Requirement: Opening hand
The bundled rules SHALL state that each player draws an opening hand of 7 cards, and SHALL NOT give either player any other turn-1 bonus, such as attacking or an additional card.

#### Scenario: Opening hand size
- **WHEN** a player looks up how many cards to draw at the start of a duel
- **THEN** the rules state that both players draw 7

#### Scenario: No turn-1 attack rule
- **WHEN** a player reads the opening hand rules
- **THEN** the rules don't say that Player 1 may attack on turn 1

### Requirement: Face-card mulligan
The bundled rules SHALL state that a player whose opening hand has no face cards (J, Q, K) may reveal it, shuffle it into their deck and draw a new hand of 7, and that each player may do this once.

#### Scenario: Hand with no face cards
- **WHEN** a player whose opening hand has no face cards looks up whether they can redraw
- **THEN** the rules state they may reveal it, shuffle it into their deck and draw a new 7, once

#### Scenario: Hand with a face card
- **WHEN** a player whose opening hand has at least one face card looks up whether they can redraw
- **THEN** the rules state the mulligan applies only to hands with no face cards

### Requirement: First player skips first draw
The bundled rules SHALL state that the player who goes first skips the Draw phase of their first turn, and that the other player draws normally on their first turn.

#### Scenario: Player 1's first turn
- **WHEN** the player going first looks up whether they draw on their first turn
- **THEN** the rules state they skip that Draw phase

#### Scenario: Player 2's first turn
- **WHEN** the player going second looks up whether they draw on their first turn
- **THEN** the rules state they draw 1 card in their Draw phase as normal, with no additional card

### Requirement: Recruit uses the Energy action
The bundled rules SHALL state that a player may Recruit during their own Main phase, that recruiting uses that turn's Energy action, and that only the turn's Energy action can be used to recruit, not extra Energy plays granted by an ability.

#### Scenario: Recruit and play Energy
- **WHEN** a player who recruited in Main 1 looks up whether they can play a number card as Energy in Main 2
- **THEN** the rules state they can't, because recruiting used their Energy action

#### Scenario: Recruit and summon in the same turn
- **WHEN** a player looks up whether they can summon the face card they just recruited
- **THEN** the rules state they can, using their Character action that turn

#### Scenario: Extra Energy plays
- **WHEN** a player with extra Energy plays from an ability looks up whether they can recruit with one of them
- **THEN** the rules state they can't

#### Scenario: Recruit after playing an Ace
- **WHEN** a player who played an Ace this turn looks up whether they can recruit
- **THEN** the rules state they can't, because the Ace used their Energy action

### Requirement: Recruit combinations
The bundled rules SHALL state that recruiting needs 3 number cards (2–10), taken from the player's hand, their Energy rows, or both, that form either 3 of a kind (3 cards of the same rank) or a straight (3 cards of the same suit with consecutive ranks).

#### Scenario: Mixing hand and field
- **WHEN** a player looks up whether they can recruit with two 7s from their hand and a 7 from an Energy row
- **THEN** the rules state they can

#### Scenario: Same-suit straight
- **WHEN** a player looks up whether a 4, 5 and 6 of Hearts can be used to recruit
- **THEN** the rules state they can, as a straight

#### Scenario: Mixed-suit straight
- **WHEN** a player looks up whether a 4 of Hearts, 5 of Spades and 6 of Hearts can be used to recruit
- **THEN** the rules state they can't, because a straight's cards must all share a suit

#### Scenario: Pair
- **WHEN** a player looks up whether two cards of the same rank can be used to recruit
- **THEN** the rules state they can't, because recruiting needs 3 cards

### Requirement: Recruit excludes Aces and face cards
The bundled rules SHALL state that Aces in hand, spent Aces and face cards (J, Q, K) can't be used to recruit.

#### Scenario: Spent Ace in a straight
- **WHEN** a player looks up whether a spent Ace, a 2 and a 3 of the same suit can be used to recruit
- **THEN** the rules state they can't, because Aces can't be used to recruit

#### Scenario: Face cards as 3 of a kind
- **WHEN** a player looks up whether three Kings can be used to recruit
- **THEN** the rules state they can't, because only number cards can be used to recruit

### Requirement: Recruit search
The bundled rules SHALL state that after revealing the 3 cards, the player searches their deck for one face card, reveals it and puts it in their hand, then puts the 3 revealed cards into their deck and shuffles it once. For 3 of a kind the face card is of one of the 3 cards' suits. For a straight it can be of any suit.

#### Scenario: 3 of a kind search
- **WHEN** a player recruits with the 8 of Spades, 8 of Hearts and 8 of Clubs
- **THEN** the rules state they may search for a face card of Spades, Hearts or Clubs, but not Diamonds

#### Scenario: Straight search
- **WHEN** a player recruits with the 3, 4 and 5 of Diamonds
- **THEN** the rules state they may search for a face card of any suit

#### Scenario: Only face cards
- **WHEN** a player looks up whether they can recruit an Ace or a number card
- **THEN** the rules state they can search only for a face card (J, Q, K)

#### Scenario: Both cards revealed
- **WHEN** a player recruits
- **THEN** the rules state they reveal the 3 cards they use and the face card they find to their opponent

#### Scenario: One shuffle
- **WHEN** a player looks up when to shuffle during a recruit
- **THEN** the rules state they shuffle once, after the search, with the 3 revealed cards put into the deck

### Requirement: Recruit with no match
The bundled rules SHALL state that a player may recruit even if no matching face card is left in their deck; the 3 cards are still shuffled in and the player finds nothing.

#### Scenario: No face card left
- **WHEN** a player recruits with a straight and their deck has no face cards left
- **THEN** the rules state the player finds nothing, and the 3 cards are still shuffled into the deck

### Requirement: Recruiting is not playing an Energy card
The bundled rules SHALL state that recruiting doesn't count as playing an Energy card, and that Energy cards taken from an Energy row to recruit stop giving their stats as soon as they leave it.

#### Scenario: Play-Energy trigger
- **WHEN** a player with an ability that triggers "when you play an Energy card" recruits
- **THEN** the rules state the ability doesn't trigger

#### Scenario: Stats from field cards
- **WHEN** a player recruits with the 2 and 4 of Spades from their Spades Energy row and a third card
- **THEN** the rules state their Spades Character loses the +2 Attack those cards gave

### Requirement: Interrupt windows
The bundled rules SHALL define two interrupt windows in the opponent's Combat phase: "When an opposing Character attacks", after attackers are declared and before blockers, and "After blockers are declared", before damage is dealt. Interrupts SHALL be used only in these windows.

#### Scenario: Window before blocks
- **WHEN** a player looks up when an Ace with timing "When an opposing Character attacks." is played
- **THEN** the rules state it is played after the opponent declares attackers and before blockers are declared

#### Scenario: Window before damage
- **WHEN** a player looks up when an Ace with timing "After blockers are declared." is played
- **THEN** the rules state it is played after blockers are declared and before damage is dealt

#### Scenario: Outside combat
- **WHEN** a player looks up whether they can play an interrupt Ace during their opponent's Main phase
- **THEN** the rules state they can't, because interrupts are used only in the two combat windows

### Requirement: Only the defending player interrupts
The bundled rules SHALL state that interrupts are used only during your opponent's turn, so the active player can't respond to an interrupt.

#### Scenario: Interrupt on your own turn
- **WHEN** an attacking player looks up whether they can play an interrupt Ace during their own Combat phase
- **THEN** the rules state they can't, because interrupts are used only on the opponent's turn

#### Scenario: Responding to an interrupt
- **WHEN** an attacking player looks up whether they can respond to their opponent's interrupt Ace
- **THEN** the rules state they can't

### Requirement: Ace timing decides when it is played
The bundled rules SHALL state that an Ace whose timing names an interrupt window is an interrupt Ace and is played only in that window, and that an Ace with timing "Your Main Phase." or no timing is played only in your own Main phases.

#### Scenario: Ace with no timing
- **WHEN** a player looks up when an Ace with no timing text is played
- **THEN** the rules state it is played in your own Main phase

#### Scenario: Interrupt Ace on your own turn
- **WHEN** a player looks up whether they can play an interrupt Ace in their own Main phase
- **THEN** the rules state they can't, because it is played only in the window its timing names

### Requirement: One interrupt Ace per opponent's turn
The bundled rules SHALL state that a player may play at most one interrupt Ace during each of their opponent's turns.

#### Scenario: Two interrupt Aces
- **WHEN** a player who played an interrupt Ace when an opposing Character attacked looks up whether they can play another after blockers are declared, in the same turn
- **THEN** the rules state they can't

### Requirement: Interrupt Aces cost no action
The bundled rules SHALL state that playing an interrupt Ace doesn't use an Energy action or a Character action, on either player's turn.

#### Scenario: Actions after an interrupt
- **WHEN** a player who played an interrupt Ace on their opponent's turn looks up whether they can take their Energy action on their next turn
- **THEN** the rules state they can

### Requirement: Interrupt Aces go face down
The bundled rules SHALL state that after an interrupt Ace's effect resolves, it is placed face down in its suit's Energy row, where it gives no stats until it is flipped face up.

#### Scenario: Stats after an interrupt
- **WHEN** a player looks up whether a face-down Ace gives its suit's Character +1 Attack and +1 Defense
- **THEN** the rules state it gives no stats until it is flipped face up

#### Scenario: Character defeated
- **WHEN** a player looks up what happens to a face-down Ace when the Character in its column is defeated
- **THEN** the rules state it stays face down in the Energy row, like other Energy cards

### Requirement: Flipping a face-down Ace
The bundled rules SHALL state that in any of your own Main phases you may use your Energy action, or an extra Energy play from an ability, to flip one face-down Ace face up. It then becomes a spent Ace, and flipping counts as playing an Energy card of its suit.

#### Scenario: Flip with the Energy action
- **WHEN** a player looks up how to get the stats from a face-down Ace
- **THEN** the rules state they use their Energy action in their Main phase to flip it, and it then gives +1 Attack and +1 Defense

#### Scenario: Flip and play Energy
- **WHEN** a player who flipped an Ace in Main 1 looks up whether they can play a number card as Energy in Main 2
- **THEN** the rules state they can't, because flipping used their Energy action

#### Scenario: Flip with an extra Energy play
- **WHEN** a player with extra Energy plays from an ability looks up whether they can use one to flip a face-down Ace
- **THEN** the rules state they can

#### Scenario: Flip triggers Energy abilities
- **WHEN** a player with an ability that triggers "when you play an Energy card in Clubs" flips a face-down Clubs Ace
- **THEN** the rules state the ability triggers

#### Scenario: Never flipped
- **WHEN** a player looks up whether they must flip a face-down Ace
- **THEN** the rules state flipping is optional, and an unflipped Ace stays face down

### Requirement: Interrupting Character abilities
The bundled rules SHALL state that a Character ability may name an interrupt window and is then used only in that window, on the opponent's turn. A blocking Character SHALL NOT be exhausted to pay for an ability. The one-interrupt-Ace limit SHALL NOT apply to Character abilities.

#### Scenario: Blocker pays with exhaust
- **WHEN** a player looks up whether a Character blocking this combat can be exhausted to pay for its interrupting ability
- **THEN** the rules state it can't

#### Scenario: Ability and Ace in one turn
- **WHEN** a player who used an interrupting Character ability looks up whether they can also play an interrupt Ace that turn
- **THEN** the rules state they can, because the one-Ace limit applies only to Aces
