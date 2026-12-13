# deck-reference Specification

## Purpose

Gives players a readable, at-the-table view of a deck's Leader, suit Characters and Aces while they play with physical cards, so abilities can be checked at a glance.

## Requirements

### Requirement: Reference layout
The deck reference view SHALL show the Leader with its leader ability, then one column per suit in the order Spades, Hearts, Diamonds, Clubs, each with its Character's name, base Attack/Defense, Tier 1, Tier 2 and Tier 3 abilities, and that suit's Ace with its effect and timing.

#### Scenario: Open reference for a complete deck
- **WHEN** the user opens the reference view for a complete deck
- **THEN** the Leader ability and all four suit columns with their abilities and Aces are shown

#### Scenario: Leader shows only its leader ability
- **WHEN** the reference view shows the Leader
- **THEN** the Leader's leader ability is shown and its tier abilities are not presented as active

### Requirement: Card detail from reference
Tapping any card in the reference view SHALL open its full card detail, and returning SHALL restore the reference view at the same position.

#### Scenario: Tap and return
- **WHEN** the user taps the Diamonds Ace and then goes back
- **THEN** the reference view is shown at the same scroll position

### Requirement: Readable at the table
The reference view SHALL respect the device's text-size setting and SHALL keep the screen awake while it is open.

#### Scenario: Screen stays on
- **WHEN** the reference view is open and the device's auto-lock time passes with no touches
- **THEN** the screen stays on

#### Scenario: Large text
- **WHEN** the device text size is set to its largest accessibility size
- **THEN** all ability text remains readable without truncation

### Requirement: Incomplete or missing cards
The reference view SHALL be available for incomplete decks, showing empty or missing slots in place.

#### Scenario: Missing Ace
- **WHEN** the reference view opens for a deck whose Clubs Ace is missing
- **THEN** the Clubs column shows the Ace as missing with its card reference
