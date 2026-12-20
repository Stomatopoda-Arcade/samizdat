# Spec Delta

## MODIFIED Requirements

### Requirement: Same content in both formats
The Markdown and PDF print sheets SHALL contain the same information in the same order. The PDF's card previews and cut-out sheet are additions to the PDF only and SHALL NOT appear in the Markdown sheet.

#### Scenario: Comparing formats
- **WHEN** a creator reads both sheets for one set
- **THEN** every set header field and card entry in one also appears, in the same order, in the other

#### Scenario: Card images only in the PDF
- **WHEN** a creator reads both sheets for a set with frames and art
- **THEN** the PDF shows card previews and ends with the cut-out sheet, and the Markdown sheet has no images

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

## ADDED Requirements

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
