# set-print-sheet Specification

## Purpose

Lets players use a set without the app by giving set creators a printable PDF reference of every card in the set and a Markdown setlist, generated alongside the set archive by the set tooling.

## Requirements

### Requirement: Print sheet generated with the archive
When the pack command packs a valid set, it SHALL also write a Markdown print sheet as `README.md` in the set's folder, and a PDF print sheet next to the archive with the archive's file name and the extension `.pdf`. The generated `README.md` SHALL NOT be included in the archive. The command SHALL replace a `README.md` it generated earlier, but SHALL keep any other existing `README.md`, print a warning, and still write the archive and PDF.

#### Scenario: Default output paths
- **WHEN** a creator packs `sets/my-set` without options
- **THEN** `sets/my-set.zip`, `sets/my-set/README.md` and `sets/my-set.pdf` are written and the command prints all three paths

#### Scenario: Custom archive path
- **WHEN** a creator packs `sets/my-set` with `--out dist/release.zip`
- **THEN** the print sheets are written as `sets/my-set/README.md` and `dist/release.pdf`

#### Scenario: Creator's own README
- **WHEN** the set's folder has a `README.md` the pack command did not generate
- **THEN** that file is unchanged, a warning names it, and the archive and PDF are written

### Requirement: No print sheet for an invalid set
The pack command SHALL NOT write or overwrite either print sheet when the set fails validation.

#### Scenario: Invalid set
- **WHEN** a creator packs a set with an unbalanced suit
- **THEN** the problems are listed, the command exits with status 1, and no `README.md` or `.pdf` file is written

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
Each Character entry in the PDF SHALL show its name, suit, base Attack and base Defense, Tier 1, Tier 2 and Tier 3 abilities and its leader ability, each ability with its name and text. It SHALL also show the Character's tags and flavor text when it has them. Omitted base stats SHALL be shown with their defaults.

#### Scenario: Default stats
- **WHEN** a Character omits base Attack and base Defense
- **THEN** its entry shows 0 Attack and 1 Defense

#### Scenario: All abilities listed
- **WHEN** a Character is printed
- **THEN** its three tier abilities appear labelled Tier 1, Tier 2 and Tier 3, followed by its leader ability labelled Leader

### Requirement: Ace entries
Each Ace entry in the PDF SHALL show its name, suit, timing and effect. It SHALL also show the effect name, tags and flavor text when the Ace has them. An Ace without a timing SHALL be shown with the default timing "Your Main Phase.".

#### Scenario: Default timing
- **WHEN** an Ace omits `timing`
- **THEN** its entry shows the timing "Your Main Phase."

#### Scenario: Interrupt timing
- **WHEN** an Ace's timing is "When an opposing Character attacks."
- **THEN** its entry shows that timing exactly

### Requirement: Card text printed literally
The print sheets SHALL show all set text exactly as written: markup characters SHALL NOT be interpreted as formatting, and line breaks in multi-line fields SHALL be kept.

#### Scenario: Markdown characters in text
- **WHEN** a set's description is `Deal **2** damage_now`
- **THEN** both the rendered Markdown and the PDF show `Deal **2** damage_now` without bold or italics

#### Scenario: Line breaks
- **WHEN** a set's description contains a line break
- **THEN** the text continues on a new line at that point in both sheets

### Requirement: Markdown setlist
The Markdown print sheet SHALL contain the same set header as the PDF and, under each suit's heading, a list of the suit's cards in the same order as the PDF. Each list item SHALL show only the card's name and whether it is a Character or an Ace. The Markdown sheet SHALL NOT include stats, abilities, timing, effects, tags, flavor text or images.

#### Scenario: Comparing formats
- **WHEN** a creator reads both sheets for one set
- **THEN** both show the same header fields and the same cards in the same order

#### Scenario: Card details only in the PDF
- **WHEN** a creator reads both sheets for a set with frames, art and flavor text
- **THEN** the PDF shows each card's text, preview and cut-out, and the Markdown sheet shows only each card's name and kind

### Requirement: Printable PDF
The PDF SHALL use the shared print style, SHALL keep each card entry on a single page whenever the entry fits on one page, and SHALL render the suit symbols and Latin, Greek and Cyrillic letters.

#### Scenario: Entry near a page end
- **WHEN** a card entry would start near the bottom of a page and not fit there
- **THEN** the whole entry starts on the next page

#### Scenario: Unicode names
- **WHEN** a Character's name contains accented or Cyrillic letters
- **THEN** the PDF shows the letters correctly

#### Scenario: Styled sheet
- **WHEN** a creator opens the PDF print sheet
- **THEN** it shows the Samizdat logo and wordmark with the set's title block on the first page, the typewriter face throughout, and each suit section under a key-badge heading holding the suit symbol

### Requirement: Warning for unprintable characters
When set text contains characters the PDF cannot render, such as emoji, the pack command SHALL still write both sheets. It SHALL print a warning naming each affected card and field, and SHALL still exit with status 0.

#### Scenario: Emoji in flavor text
- **WHEN** a Character's flavor text contains an emoji
- **THEN** the zip and both sheets are written and a warning names the card and its flavor field

### Requirement: Suit colours in the PDF
The PDF SHALL draw Hearts and Diamonds symbols and badges in press red and Spades and Clubs in ink.

#### Scenario: Diamonds section
- **WHEN** the PDF draws the Diamonds section heading
- **THEN** its ♦ symbol is press red

#### Scenario: Clubs section
- **WHEN** the PDF draws the Clubs section heading
- **THEN** its ♣ symbol is ink

### Requirement: Card preview beside each entry
Each card entry in the PDF's text reference SHALL show a preview beside its text: the card's art box at 4:3 with rounded corners, without the frame and with no text drawn on it. The preview SHALL stay on the same page as its entry.

#### Scenario: Preview next to rules
- **WHEN** a creator reads a Character's entry in the PDF
- **THEN** that Character's art box sits beside its abilities on the same page

#### Scenario: No text on the preview
- **WHEN** a preview is drawn
- **THEN** it shows no name, stats or ability names, which the entry's text already gives

### Requirement: Cut-out sheet at standard card size
After the text reference, the PDF SHALL draw a cut-out sheet: one card for every card in the set, in reference order, each exactly 63.5 × 88.9 mm (2.5 × 3.5 in) with rounded corners, nine to a page in a 3 × 3 grid centred on the page, on both A4 and US Letter.

#### Scenario: Printed size
- **WHEN** a creator prints a cut-out page at 100% scale
- **THEN** each card measures 63.5 × 88.9 mm, the size of a standard playing card

#### Scenario: Grid and order
- **WHEN** a set has 11 cards
- **THEN** the cut-out sheet fills one page of nine and a second page of two, in reference order

### Requirement: Cut marks
Each cut-out page SHALL carry thin cut marks outside the cards, at every card edge, so the cards can be cut out accurately. Cut marks SHALL NOT be drawn over any card.

#### Scenario: Cutting out a card
- **WHEN** a player lines a ruler up with a pair of cut marks
- **THEN** the line runs along a card's edge without crossing another card

### Requirement: Cut-out card content
Each cut-out card SHALL show its frame, art box and name. Beneath the art, centred, it SHALL show the card's tags, comma-separated, in the lighter regular face. A Character SHALL then show its Tier 1, Tier 2, Tier 3 and leader ability names; an Ace, `Effect` with its effect name if any, then its full effect text. Cut-out cards SHALL NOT show Character ability text, timing or flavor.

#### Scenario: Character cut-out
- **WHEN** the cut-out of a Character with 2 Attack and 3 Defense is drawn
- **THEN** it shows its name, its tags under the art, its four ability names labelled Tier 1, Tier 2, Tier 3 and Leader without their text, and `2/3` in the bottom-right corner

#### Scenario: Ace cut-out
- **WHEN** the cut-out of an Ace with an effect name is drawn
- **THEN** it shows the Ace's name, its tags, `Effect` with the effect name, and the full effect text, with no stats or timing

#### Scenario: Ace with an unnamed effect
- **WHEN** the cut-out of an Ace whose effect has no name is drawn
- **THEN** it shows `Effect` alone on its line, then the full effect text

#### Scenario: Long names
- **WHEN** a card or ability name is too long for its line on the cut-out
- **THEN** the name shrinks to fit inside the card and is never cut off

### Requirement: Cut-out stats in the corner
A Character's cut-out SHALL show its base Attack and base Defense as bold numbers only, `Attack/Defense`, in the bottom-right corner, clear of the frame's corner symbol and below every other line of text. Aces SHALL show no stats.

#### Scenario: Stats in the corner
- **WHEN** the cut-out of a Character with 2 Attack and 3 Defense is drawn
- **THEN** `2/3` appears in its bottom-right corner, and the words Attack and Defense do not appear

### Requirement: Card frames on cut-outs
Cut-out cards SHALL draw the set's frame image for the card's suit stretched over the whole card, as the app does. When the set has no frame for that suit, they SHALL draw a default frame: a border in the suit's colour with the suit symbol in two corners.

#### Scenario: Set frame
- **WHEN** the set's `frames.hearts` names an image
- **THEN** every Hearts cut-out card is drawn on that image

#### Scenario: No frame
- **WHEN** the set has no frame for Clubs
- **THEN** every Clubs cut-out card has an ink border with ♣ in two corners

### Requirement: Card art box
Previews and cut-out cards SHALL draw the card's `image` cropped to fill a 4:3 landscape art box, centred, without stretching. On a cut-out the box SHALL span the card's width inside its frame, under the name. When the card has no image, the box SHALL show the suit symbol in the suit's colour on a plain fill that stands out from what is behind the box: key face on a cut-out, white in a preview on its key-face panel.

#### Scenario: Art cropped to fit
- **WHEN** a card's art is portrait or square
- **THEN** it fills the art box, centred, with its top and bottom edges cropped and its proportions kept

#### Scenario: No art
- **WHEN** a Spades card has no image
- **THEN** its art box shows a large ink ♠

### Requirement: All set image formats print
Previews and cut-out cards SHALL show PNG, JPEG and WebP images, including PNG transparency in frames, and SHALL embed each image at no more than about 300 dots per inch at cut-out size.

#### Scenario: WebP art
- **WHEN** a card's image is a WebP file
- **THEN** its preview and cut-out show the art

#### Scenario: Transparent frame
- **WHEN** a frame PNG has a transparent middle
- **THEN** the card's content shows through the transparent area

#### Scenario: Large image
- **WHEN** a card's art is 3000 × 4200 pixels
- **THEN** the PDF embeds it cropped to 4:3 at roughly 660 × 495 pixels, so the PDF stays small

### Requirement: Export the PDF print sheet from the app
The user SHALL be able to export the PDF print sheet of any installed set from the set's page, whether it was imported, bundled with the app or released from the builder. The release screen SHALL also offer it for a draft's latest release while that release is installed. The PDF SHALL have the same content and layout as the one the pack command writes for the same set and paper size, including the cut-out sheet. The Markdown setlist SHALL NOT be offered in the app.

#### Scenario: Imported set
- **WHEN** the user opens a set they imported and exports its PDF
- **THEN** the share sheet opens with a `.pdf` file showing the installed version and content hash

#### Scenario: Demo set
- **WHEN** the user opens the demo set's page
- **THEN** exporting its PDF is offered

#### Scenario: Export after a release
- **WHEN** the author releases a set and exports its PDF
- **THEN** the share sheet opens with a `.pdf` file showing the release's version and content hash

#### Scenario: Draft edited since
- **WHEN** the author edits a draft after releasing it and exports the PDF
- **THEN** the PDF shows the released cards, not the later edits

#### Scenario: Never released
- **WHEN** a draft has no installed release
- **THEN** its release screen doesn't offer a PDF

### Requirement: Paper size in the app
The app SHALL let the user choose A4 or US Letter for the exported PDF, starting with A4.

#### Scenario: US Letter
- **WHEN** the user chooses US Letter and exports
- **THEN** the PDF's pages are US Letter size

### Requirement: PDF export is separate from the set
The PDF SHALL be a separate file that is never added to the set zip. A failed PDF export SHALL show an error and SHALL NOT affect the installed set. The app SHALL NOT keep the PDF after sharing it.

#### Scenario: Export fails
- **WHEN** the PDF can't be made
- **THEN** an error is shown, and the set stays installed. A release can still be shared

### Requirement: Unprintable characters are reported in the app
Before sharing a PDF, the app SHALL name each card and field that has characters the PDF can't show, and SHALL still let the user export it.

#### Scenario: Emoji in a card
- **WHEN** an installed card's flavor text has an emoji and the user exports the PDF
- **THEN** the app names the card, the field and the character, and the user can continue
