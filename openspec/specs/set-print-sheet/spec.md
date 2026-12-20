# set-print-sheet Specification

## Purpose

Lets players use a set without the app by giving set creators a printable Markdown and PDF reference of every card in the set, generated alongside the set archive by the set tooling.

## Requirements

### Requirement: Print sheet generated with the archive
When the pack command packs a valid set, it SHALL also write a Markdown print sheet and a PDF print sheet next to the archive, with the archive's file name and the extensions `.md` and `.pdf`.

#### Scenario: Default output paths
- **WHEN** a creator packs `sets/my-set` without options
- **THEN** `sets/my-set.zip`, `sets/my-set.md` and `sets/my-set.pdf` are written and the command prints all three paths

#### Scenario: Custom archive path
- **WHEN** a creator packs with `--out dist/release.zip`
- **THEN** the print sheets are written as `dist/release.md` and `dist/release.pdf`

### Requirement: No print sheet for an invalid set
The pack command SHALL NOT write or overwrite either print sheet when the set fails validation.

#### Scenario: Invalid set
- **WHEN** a creator packs a set with an unbalanced suit
- **THEN** the problems are listed, the command exits with status 1, and no `.md` or `.pdf` file is written

### Requirement: Opting out of the print sheet
The pack command SHALL accept `--no-print`, which skips both print sheets and leaves any existing sheet files untouched.

#### Scenario: Skipping the sheet
- **WHEN** a creator packs with `--no-print`
- **THEN** only the archive is written

### Requirement: Paper size
The pack command SHALL accept `--paper a4` or `--paper letter` to set the PDF page size, defaulting to A4, and SHALL reject any other value with a usage message.

#### Scenario: US Letter
- **WHEN** a creator packs with `--paper letter`
- **THEN** every page of the PDF is 8.5 × 11 inches

#### Scenario: Unknown paper size
- **WHEN** a creator packs with `--paper a3`
- **THEN** the command prints its usage and exits with status 2 without writing any file

### Requirement: Set header
Each print sheet SHALL begin with the set's name, version, universe name and the short content hash the app shows. It SHALL also include the description, authors and license when the set has them.

#### Scenario: Matching the installed set
- **WHEN** a player compares the printed short hash with the one the app shows for the installed set
- **THEN** the two are identical for the same set content

### Requirement: Card order
The print sheet SHALL group cards by suit in the order Spades, Hearts, Diamonds, Clubs. Within each suit it SHALL list Characters before Aces, each in the order they appear in `set.json`.

#### Scenario: Grouping
- **WHEN** a set lists a Hearts Ace before a Spades Character in `set.json`
- **THEN** the Spades section with its Character comes before the Hearts section with its Ace

### Requirement: Character entries
Each Character entry SHALL show its name, suit, base Attack and base Defense, Tier 1, Tier 2 and Tier 3 abilities and its leader ability, each ability with its name and text. It SHALL also show the Character's tags and flavor text when it has them. Omitted base stats SHALL be shown with their defaults.

#### Scenario: Default stats
- **WHEN** a Character omits base Attack and base Defense
- **THEN** its entry shows 0 Attack and 1 Defense

#### Scenario: All abilities listed
- **WHEN** a Character is printed
- **THEN** its three tier abilities appear labelled Tier 1, Tier 2 and Tier 3, followed by its leader ability labelled Leader

### Requirement: Ace entries
Each Ace entry SHALL show its name, suit, timing and effect. It SHALL also show the effect name, tags and flavor text when the Ace has them. An Ace without a timing SHALL be shown with the default timing "Your Main Phase.".

#### Scenario: Default timing
- **WHEN** an Ace omits `timing`
- **THEN** its entry shows the timing "Your Main Phase."

#### Scenario: Interrupt timing
- **WHEN** an Ace's timing is "When an opposing Character attacks."
- **THEN** its entry shows that timing exactly

### Requirement: Card text printed literally
The print sheets SHALL show all set text exactly as written: markup characters SHALL NOT be interpreted as formatting, and line breaks in multi-line fields SHALL be kept.

#### Scenario: Markdown characters in text
- **WHEN** an ability's text is `Deal **2** damage_now`
- **THEN** both the rendered Markdown and the PDF show `Deal **2** damage_now` without bold or italics

#### Scenario: Line breaks
- **WHEN** an ability's text contains a line break
- **THEN** the text continues on a new line at that point in both sheets

### Requirement: Same content in both formats
The Markdown and PDF print sheets SHALL contain the same information in the same order.

#### Scenario: Comparing formats
- **WHEN** a creator reads both sheets for one set
- **THEN** every set header field and card entry in one also appears, in the same order, in the other

### Requirement: Printable PDF
The PDF SHALL use black text on a white background, SHALL keep each card entry on a single page whenever the entry fits on one page, and SHALL render the suit symbols and Latin, Greek and Cyrillic letters.

#### Scenario: Entry near a page end
- **WHEN** a card entry would start near the bottom of a page and not fit there
- **THEN** the whole entry starts on the next page

#### Scenario: Unicode names
- **WHEN** a Character's name contains accented or Cyrillic letters
- **THEN** the PDF shows the letters correctly

### Requirement: Warning for unprintable characters
When set text contains characters the PDF cannot render, such as emoji, the pack command SHALL still write both sheets. It SHALL print a warning naming each affected card and field, and SHALL still exit with status 0.

#### Scenario: Emoji in flavor text
- **WHEN** a Character's flavor text contains an emoji
- **THEN** the zip and both sheets are written, a warning names the card and its flavor field, and the Markdown sheet keeps the emoji
