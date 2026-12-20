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

#### Scenario: Recruit in the quick reference
- **WHEN** the user opens the quick reference
- **THEN** it lists Recruit as a use of the Energy action, with 3 of a kind and a same-suit straight of 3 as the combinations that qualify

#### Scenario: Stat cap in the quick reference
- **WHEN** the user opens the quick reference
- **THEN** it states that total Attack and total Defense can't go above 6, and that extra damage isn't Attack and isn't limited by the cap

#### Scenario: Interrupts in the quick reference
- **WHEN** the user opens the quick reference
- **THEN** it names the two interrupt windows and states that only the defending player interrupts, at most one Ace per opponent's turn, and that an interrupt Ace goes face down and is flipped later with an Energy action

### Requirement: Agreed rules clarifications
The bundled rules SHALL state that: an Ace is played when its timing says; a Main-phase Ace uses that turn's Energy action; a deck is one Leader, one Character per suit and one Ace per suit with no Character repeated, Leader included; the Leader contributes only its leader ability; duels compare set content hashes; in free play each deck uses cards from a single set, from any universe, and the two players' sets may differ.

#### Scenario: Ace timing question
- **WHEN** a player looks up whether a Main-phase Ace and an Energy card can both be played in one turn
- **THEN** the rules state that playing an Ace in your Main phase uses that turn's Energy action

#### Scenario: No Aces on the opponent's turn
- **WHEN** a player looks up whether they can play an Ace with timing "Your Main Phase." during their opponent's turn
- **THEN** the rules state they can't, because its timing names your Main phase

#### Scenario: Free play deck sets
- **WHEN** a player looks up which cards a free-play duel deck may use
- **THEN** the rules state that all of a deck's cards come from one set, of any universe, and that the opponent may use a different set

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

## ADDED Requirements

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
