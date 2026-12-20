# set-format Specification

## Purpose

Defines the versioned Samizdat set file: how a set, its universe and its Character and Ace cards are described, the rules a valid set must meet, and how sets and cards are identified consistently across devices.

## Requirements

### Requirement: Set archive layout
A set SHALL be a zip archive with a `set.json` manifest at its root. Image files referenced by the manifest SHALL be included at the archive paths the manifest gives. Files the manifest does not reference SHALL be ignored.

#### Scenario: Minimal valid set
- **WHEN** a zip contains only a valid `set.json` that references no images
- **THEN** it is a valid set

#### Scenario: Missing manifest
- **WHEN** a zip has no `set.json` at its root
- **THEN** it is rejected as not a Samizdat set

### Requirement: Manifest identity and versioning
The manifest SHALL declare a format marker `samizdat-set`, a format version (integer, currently 1), a set id, a semantic version, a name, and optionally a description, authors and license. Set ids SHALL be lowercase letters, digits, `.` and `-`, at most 64 characters.

#### Scenario: Newer format version
- **WHEN** a manifest declares a format version higher than the app supports
- **THEN** the set is rejected with a message to update the app

#### Scenario: Invalid set id
- **WHEN** a manifest's set id contains uppercase letters, spaces or exceeds 64 characters
- **THEN** the set is rejected naming the invalid field

### Requirement: Universe declaration
Each manifest SHALL declare the universe it belongs to with a universe id (same character rules as set ids) and a universe name, and optionally a description. Sets declaring the same universe id belong to the same universe.

#### Scenario: Two sets, one universe
- **WHEN** two sets declaring the same universe id are installed
- **THEN** both are listed under a single universe

### Requirement: Character cards
A Character card SHALL have an id unique within the set (lowercase letters, digits and `-`, at most 32 characters), a name, a suit (spades, hearts, diamonds or clubs), Tier 1, Tier 2 and Tier 3 abilities, and a leader ability, each ability having a name and text. It MAY have base Attack (integer 0–6, default 0) and base Defense (integer 1–6, default 1), tags, flavor text and an art image.

#### Scenario: Base stats omitted
- **WHEN** a Character omits base Attack and base Defense
- **THEN** it is treated as 0 Attack and 1 Defense

#### Scenario: Base Defense below 1 rejected
- **WHEN** a Character sets base Defense to 0
- **THEN** validation fails with an error that base Defense must be at least 1

#### Scenario: Base stat above 6 rejected
- **WHEN** a Character sets base Attack or base Defense to 7
- **THEN** validation fails with an error that the stat must be at most 6

#### Scenario: Base stats at the cap
- **WHEN** a Character sets base Attack to 6 and base Defense to 6
- **THEN** the Character is accepted

#### Scenario: Missing tier ability
- **WHEN** a Character is missing any of its three tier abilities or its leader ability
- **THEN** the set is rejected naming the card and the missing ability

### Requirement: Ace cards
An Ace card SHALL have an id unique within the set (shared namespace with Characters), a name, a suit and an effect with text. It MAY have timing text describing when it can be played, tags, flavor text and an art image.

#### Scenario: Duplicate card id
- **WHEN** an Ace and a Character in the same set share an id
- **THEN** the set is rejected naming the duplicate id

### Requirement: Suit balance
A set SHALL contain at least one Character and at least one Ace, every suit SHALL have the same number of Characters as every other suit, and every suit SHALL have the same number of Aces as every other suit.

#### Scenario: Balanced set
- **WHEN** a set has 2 Characters and 1 Ace in every suit
- **THEN** it passes the balance check

#### Scenario: Unbalanced set
- **WHEN** a set has 3 Spades Characters and 2 Characters in each other suit
- **THEN** the set is rejected with the per-suit counts shown

### Requirement: Card text is plain text
All names, ability texts, effect texts, timing texts, tags and flavor texts SHALL be plain text with line breaks allowed and no markup interpreted. Lengths SHALL be bounded: names at most 48 characters, ability, effect and timing text at most 600, flavor at most 300, at most 8 tags of at most 24 characters each.

#### Scenario: Markup is shown literally
- **WHEN** an ability's text contains `<b>bold</b>` or `**bold**`
- **THEN** it is displayed exactly as written

#### Scenario: Overlong text
- **WHEN** an ability's text exceeds 600 characters
- **THEN** the set is rejected naming the card and field

### Requirement: Images
A manifest MAY reference one card frame image per suit and one art image per card. Referenced images SHALL be PNG, JPEG or WebP, identified by their content rather than their file extension, and SHALL exist in the archive.

#### Scenario: Referenced image missing
- **WHEN** a card references an image path absent from the archive
- **THEN** the set is rejected naming the card and path

#### Scenario: Disguised file
- **WHEN** a referenced `.png` file does not contain PNG, JPEG or WebP data
- **THEN** the set is rejected naming the file

### Requirement: Card references
A card SHALL be referenced across the app and between devices as `<setId>/<cardId>`, independent of set version.

#### Scenario: Reference survives upgrade
- **WHEN** a set is upgraded to a new version that keeps a card id
- **THEN** the card reference still resolves to that card

### Requirement: Set content hash
Each set SHALL have a content hash computed from `set.json` and the referenced files' paths and bytes, independent of zip compression, file order or unreferenced files. Two devices SHALL compute the same hash for the same set content.

#### Scenario: Repacked archive
- **WHEN** the same set files are zipped with a different compression level and file order
- **THEN** the content hash is unchanged

#### Scenario: Edited text
- **WHEN** any character of `set.json` or any byte of a referenced image changes
- **THEN** the content hash changes
