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
The Rules tab SHALL provide a quick reference summarizing the turn sequence (Ready, Draw, Main with its once-per-turn plays, Combat) and combat resolution in a single screen.

#### Scenario: Open quick reference
- **WHEN** the user opens the quick reference
- **THEN** the turn phases and their once-per-turn limits are shown on one screen

### Requirement: Agreed rules clarifications
The bundled rules SHALL state that: playing an Ace uses that turn's Energy play; a deck is one Leader, one Character per suit and one Ace per suit with no Character repeated, Leader included; the Leader contributes only its leader ability; duels compare set content hashes; in free play each deck uses cards from a single set, from any universe, and the two players' sets may differ.

#### Scenario: Ace timing question
- **WHEN** a player looks up whether an Ace and an Energy card can both be played in one turn
- **THEN** the rules state that playing an Ace uses that turn's Energy play

#### Scenario: Free play deck sets
- **WHEN** a player looks up which cards a free-play duel deck may use
- **THEN** the rules state that all of a deck's cards come from one set, of any universe, and that the opponent may use a different set

### Requirement: Character stats and defeat
The bundled rules SHALL state that Character base Attack/Defense is set per card and defaults to 0 Attack / 1 Defense; that a Character whose total Defense is 0 is defeated immediately; and that otherwise a Character is defeated when it takes damage greater than or equal to its total Defense in one combat.

#### Scenario: Default stats
- **WHEN** a player looks up a Character's stats when its card gives none
- **THEN** the rules state it has 0 Attack and 1 Defense

#### Scenario: Zero-Defense Character
- **WHEN** a player looks up what happens to a Character summoned with 0 total Defense
- **THEN** the rules state it is defeated immediately

#### Scenario: Zero damage
- **WHEN** a Character with 1 or more total Defense is blocked by a Character with 0 Attack
- **THEN** the rules state it takes no damage and is not defeated

### Requirement: Energy card stats
The bundled rules SHALL state that even Energy cards (2, 4, 6, 8, 10) give +1 Attack and odd Energy cards (3, 5, 7, 9) give +1 Defense to their suit's Character, and that an Ace placed in the Energy row gives +1 Attack and +1 Defense.

#### Scenario: Even card
- **WHEN** a player looks up what a 6 played as Energy gives
- **THEN** the rules state it gives +1 Attack

#### Scenario: Odd card
- **WHEN** a player looks up what a 7 played as Energy gives
- **THEN** the rules state it gives +1 Defense
