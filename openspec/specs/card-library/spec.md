# card-library Specification

## Purpose

Lets players browse and search the universes, sets and cards installed on their device and read every detail of a card, as the reference library behind deck building and duels.

## Requirements

### Requirement: Browse universes
The Library tab SHALL list every universe that has at least one installed set, showing its name and number of installed sets.

#### Scenario: Universe list
- **WHEN** the user opens the Library tab with sets from two universes installed
- **THEN** both universes are listed with their set counts

#### Scenario: Empty library
- **WHEN** no sets are installed
- **THEN** the Library explains how to import a set and offers import and demo reinstall

### Requirement: Browse sets in a universe
Opening a universe SHALL list its installed sets with name, version, authors and card counts, and SHALL show the universe description when one is provided.

#### Scenario: Open universe
- **WHEN** the user opens a universe
- **THEN** its installed sets are listed

### Requirement: Browse cards in a set
Opening a set SHALL show its details (description, version, authors, license, content hash) and its cards, grouped by suit, with Characters and Aces distinguished and filterable by suit and card type.

#### Scenario: Filter by suit
- **WHEN** the user filters a set's cards to Hearts
- **THEN** only Hearts Characters and Aces are shown

### Requirement: Card detail
Opening a card SHALL show its name, suit, set and universe, tags and flavor text, and its art and suit frame when present. Characters SHALL also show base Attack/Defense and all three tier abilities and the leader ability, each labeled; Aces SHALL show their effect and timing.

#### Scenario: Character detail
- **WHEN** the user opens a Character
- **THEN** base stats, Tier 1, Tier 2, Tier 3 and Leader abilities are all shown with their labels

#### Scenario: No images provided
- **WHEN** a card and its set provide no art or frame
- **THEN** the card is shown with a default frame in its suit's style and all text intact

### Requirement: Search cards
The Library SHALL provide search across all installed cards by name or tag, case-insensitively, with results showing each card's suit, type, set and universe.

#### Scenario: Tag search
- **WHEN** the user searches for a tag shared by cards in two universes
- **THEN** matching cards from both universes are listed

#### Scenario: No results
- **WHEN** a search matches no cards
- **THEN** an empty-results message is shown

### Requirement: Card art box
The card view SHALL show a card's art in a 4:3 landscape box across the card's width, under its name and kind, cropped to fill the box without stretching. When the card has no art, the box SHALL show the suit symbol in the suit's colour.

#### Scenario: Portrait art
- **WHEN** a card's art is a portrait image
- **THEN** it fills the 4:3 box with its top and bottom cropped and its proportions kept

#### Scenario: No art
- **WHEN** a card has no art
- **THEN** its art box shows the suit symbol
