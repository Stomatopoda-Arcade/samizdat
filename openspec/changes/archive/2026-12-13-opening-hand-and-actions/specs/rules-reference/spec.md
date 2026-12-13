# Spec Delta

## MODIFIED Requirements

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
The bundled rules SHALL state that: Aces are played only during your own Main phase and playing an Ace uses that turn's Energy action; a deck is one Leader, one Character per suit and one Ace per suit with no Character repeated, Leader included; the Leader contributes only its leader ability; duels compare set content hashes; in free play each deck uses cards from a single set, from any universe, and the two players' sets may differ.

#### Scenario: Ace timing question
- **WHEN** a player looks up whether an Ace and an Energy card can both be played in one turn
- **THEN** the rules state that playing an Ace uses that turn's Energy action

#### Scenario: No Aces on the opponent's turn
- **WHEN** a player looks up whether they can play an Ace during their opponent's turn
- **THEN** the rules state that Aces are played only during your own Main phase

#### Scenario: Free play deck sets
- **WHEN** a player looks up which cards a free-play duel deck may use
- **THEN** the rules state that all of a deck's cards come from one set, of any universe, and that the opponent may use a different set

## ADDED Requirements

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
