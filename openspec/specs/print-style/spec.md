# print-style Specification

## Purpose

Gives every PDF the Samizdat tooling writes, such as the set print sheet and the rules, one recognisable look taken from the app's typewriter-key logo, while keeping the documents cheap to print and legible in greyscale.

## Requirements

### Requirement: Logo palette
Every PDF the tooling writes SHALL draw text in ink `#1C1A17` on white pages, and SHALL use press red `#C8321E` as its only accent colour, with the logo's key ring `#D9D3C5` and key face `#F3EDDF` as tints. Pages SHALL NOT be filled with a background colour.

#### Scenario: Body text colour
- **WHEN** a creator opens a generated PDF
- **THEN** its body text is ink `#1C1A17` on a white page

#### Scenario: Ink use
- **WHEN** a generated PDF page is printed
- **THEN** only headings, rules, badges and panels carry colour, and the page itself stays unprinted white

### Requirement: Greyscale legibility
All text in a generated PDF, including text on a tint or in the accent colour, SHALL have a contrast ratio of at least 4.5:1 against what is behind it.

#### Scenario: Text on a key-face panel
- **WHEN** card text is drawn on a key-face `#F3EDDF` panel
- **THEN** its contrast with the panel is at least 4.5:1

#### Scenario: Red heading
- **WHEN** a heading is drawn in press red on white
- **THEN** its contrast with the page is at least 4.5:1

### Requirement: Typewriter typography
Every generated PDF SHALL set its text in a monospace typewriter face that draws the four suit symbols and Latin, Greek and Cyrillic letters, in regular, bold and italic.

#### Scenario: Cyrillic in a heading
- **WHEN** a set name in Cyrillic is drawn as a title
- **THEN** every letter is drawn in the monospace face, none as a missing-glyph box

### Requirement: Logo and wordmark
Every generated PDF SHALL show the Samizdat logo mark, drawn as vector graphics identical in shape and colour to `assets/logo/icon.svg`, next to the lowercase wordmark `samizdat`, on its first page.

#### Scenario: Logo on the first page
- **WHEN** a creator opens a generated PDF
- **THEN** the first page shows the typewriter-key logo and the `samizdat` wordmark

#### Scenario: Sharp at any zoom
- **WHEN** a reader zooms into the logo
- **THEN** its edges stay sharp, because it is not a bitmap

### Requirement: Running header and footer
Every text page after the first SHALL carry a header with the small logo mark and the document's title, and every page SHALL show its page number at the bottom. Pages given over to a full-page grid, such as a cut-out sheet, SHALL omit the header and place the page number beside the grid. Neither SHALL overlap the page's content.

#### Scenario: Second page
- **WHEN** a generated PDF runs to a second page of text
- **THEN** that page shows the small logo and the document title at the top and its page number at the bottom

#### Scenario: Cut-out page
- **WHEN** a set print sheet draws a page of its cut-out sheet
- **THEN** the page has no header, and its page number sits at the bottom outside the grid of cards

### Requirement: Key-badge section headings
Top-level section headings SHALL be drawn beside a round badge styled as a typewriter key, an ink ring around a key-face centre, holding the section's symbol or number, with a thin press-red rule under the heading.

#### Scenario: Suit section heading
- **WHEN** a set print sheet starts its Hearts section
- **THEN** the heading shows a key badge holding ♥ followed by "Hearts", with a red rule beneath

#### Scenario: Numbered rules section
- **WHEN** the rules PDF starts its third section
- **THEN** the heading shows a key badge holding 3 followed by the section title
