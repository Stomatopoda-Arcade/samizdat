# Spec Delta

## MODIFIED Requirements

### Requirement: Turn quick reference
The Rules tab SHALL provide a quick reference summarizing the turn sequence (Ready, Draw, Main 1, Combat, Main 2, with the once-per-turn plays shared across both Main phases) and combat resolution in a single screen.

#### Scenario: Open quick reference
- **WHEN** the user opens the quick reference
- **THEN** the turn phases and their once-per-turn limits are shown on one screen

#### Scenario: Both Main phases shown
- **WHEN** the user opens the quick reference
- **THEN** it shows Main 1 before Combat and Main 2 after Combat

## ADDED Requirements

### Requirement: Two Main phases
The bundled rules SHALL state that a turn is Ready, Draw, Main 1, Combat, Main 2; that the Energy play and the Character play are each once per turn in total, taken in either Main phase; that a Character summoned in Main 2 has summoning sickness; and that Ace timing "Your Main Phase." means either Main phase.

#### Scenario: Turn order
- **WHEN** a player looks up the turn sequence
- **THEN** the rules list Ready, Draw, Main 1, Combat and Main 2 in that order

#### Scenario: Plays shared across Main phases
- **WHEN** a player who played an Energy card in Main 1 looks up whether they can play another Energy card in Main 2
- **THEN** the rules state they can't, because the Energy play is once per turn across both Main phases

#### Scenario: Summoning after combat
- **WHEN** a player looks up whether a Character summoned in Main 2 can attack
- **THEN** the rules state it has summoning sickness and can't attack until their next turn

#### Scenario: Ace timing
- **WHEN** a player looks up when an Ace with timing "Your Main Phase." can be played
- **THEN** the rules state it can be played in either Main phase
