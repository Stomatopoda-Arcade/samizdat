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
Opening a card SHALL show its name, suit, set and universe, tags and flavor text, and its art and suit frame when present. Characters SHALL also show base Attack/Defense and the names of all three tier abilities and the leader ability, each labeled, with each ability's full text available by tapping it; Aces SHALL show their effect and timing in full.

#### Scenario: Character detail
- **WHEN** the user opens a Character
- **THEN** base stats and the names of the Tier 1, Tier 2, Tier 3 and Leader abilities are all shown with their labels, without the abilities' text

#### Scenario: Ace detail
- **WHEN** the user opens an Ace that has a timing
- **THEN** its full effect text and timing are shown without tapping anything

#### Scenario: No images provided
- **WHEN** a card and its set provide no art or frame
- **THEN** the card is shown with a default frame in its suit's style and all of its details intact

### Requirement: Search cards
The Library SHALL provide search across all installed cards by name or tag, case-insensitively, with results showing each card's suit, type, set and universe.

#### Scenario: Tag search
- **WHEN** the user searches for a tag shared by cards in two universes
- **THEN** matching cards from both universes are listed

#### Scenario: No results
- **WHEN** a search matches no cards
- **THEN** an empty-results message is shown

### Requirement: Card art box
The card view SHALL show a card's art in a 4:3 landscape box across the card's width, under its name, cropped to fill the box without stretching. When the card has no art, the box SHALL show the suit symbol in the suit's colour.

#### Scenario: Portrait art
- **WHEN** a card's art is a portrait image
- **THEN** it fills the 4:3 box with its top and bottom cropped and its proportions kept

#### Scenario: No art
- **WHEN** a card has no art
- **THEN** its art box shows the suit symbol

### Requirement: Card type line
The card view SHALL show the card's suit symbol, its type (Character or Ace) and its suit name on one line directly above the card, outside the card's frame. The line SHALL NOT be repeated on the card.

#### Scenario: Character
- **WHEN** the user views a Hearts Character
- **THEN** "♥ Character · Hearts" is shown just above the card and not on it

#### Scenario: Ace
- **WHEN** the user views a Spades Ace
- **THEN** "♠ Ace · Spades" is shown just above the card and not on it

#### Scenario: Custom frame image
- **WHEN** the card's set provides a frame image for its suit
- **THEN** the line is above the frame image, not over it

### Requirement: Card content order
The card view SHALL show a card's contents from top to bottom in this order: name, art, tags, abilities (for an Ace, its effect and timing), flavor text, then base Attack and Defense for a Character. Contents a card doesn't have SHALL be left out without leaving an empty space.

#### Scenario: Character with tags and flavor
- **WHEN** the user views a Character that has tags and flavor text
- **THEN** the tags are between the art and the Tier 1 ability, the flavor text is between the Leader ability and Attack/Defense, and Attack/Defense are the last thing on the card

#### Scenario: Character without tags or flavor
- **WHEN** the user views a Character with no tags and no flavor text
- **THEN** the abilities directly follow the art, and Attack/Defense directly follow the abilities

#### Scenario: Ace with tags and flavor
- **WHEN** the user views an Ace that has tags and flavor text
- **THEN** the tags are between the art and the effect, the flavor text is last, and no Attack or Defense is shown

### Requirement: Ability modal
Tapping a Character's tier or leader ability in the card view SHALL open a modal over the current screen showing that ability's label, name and full text, exactly as written. Text too long for the screen SHALL scroll. The user SHALL be able to close the modal with a close button, by tapping outside it, or with the Android back action, and SHALL return to the same screen and scroll position.

#### Scenario: Open an ability
- **WHEN** the user taps the Tier 2 ability of a Character
- **THEN** a modal shows "Tier 2", the ability's name and its full text, and no other ability's text

#### Scenario: Close the modal
- **WHEN** the user closes the modal by any of the three ways
- **THEN** the modal disappears and the card is shown as it was before

#### Scenario: Open from the card picker
- **WHEN** the user taps an ability of a card previewed in the deck builder's card picker
- **THEN** the modal opens, and closing it returns to the picker with the preview still open and no card chosen

#### Scenario: Screen reader
- **WHEN** a screen reader focuses an ability on the card
- **THEN** it is announced as a button with its label and ability name
