# Proposal

## Why

The set print sheet is plain black-on-white text in DejaVu Sans, so it looks nothing like Samizdat, and it leaves out the set's frames and art, which are most of what makes a set recognisable on paper. Nor is there any printable copy of the game rules: they exist only in the app and in `docs/rules.md`. The app's logo, the typewriter key printed with a jester's cap (`assets/logo/icon.svg`), already gives Samizdat a look: typewriter type, ink on paper, a press red. The printed documents should share that look, and the rules should be printable too.

## What Changes

- **A shared print style** for every PDF the tooling writes, taken from the typewriter-key logo:
  - Palette: press red `#C8321E`, ink `#1C1A17`, key ring `#D9D3C5`, key face `#F3EDDF`. Pages stay white so the documents print cheaply.
  - Typewriter type: a monospace face for all text, with full coverage of suit symbols and Latin, Greek and Cyrillic letters.
  - The logo mark drawn as vector graphics from `assets/logo/icon.svg`, with the `samizdat` wordmark, on the title block and in a running header. Page numbers in the footer.
  - Section headings set on a round "key" badge, echoing the logo's typewriter key. Thin red rules divide sections.
- **The set print sheet PDF** takes on the style: a title block, suit sections with key badges and red or ink suit colours, and card entries on key-face panels.
- **A landscape art box.** Card art moves from a portrait 5:7 window, which looked like a playing card printed on a playing card, to a 4:3 landscape box across the upper part of the card, under the name, as trading card games lay out their art. This applies in the app's card view as well as on the printed cards.
- **Card previews beside the rules.** Each card entry in the set PDF shows the card's art box next to its text: the art cropped to 4:3, or the suit symbol when the card has none. The preview has no frame and no text; the entry beside it already has it all.
- **A cut-out sheet.** After the text reference, the set PDF tiles every card at standard playing-card size, 63.5 × 88.9 mm (2.5 × 3.5 in), with rounded corners, nine to a page in a 3 × 3 grid with cut marks, in reference order. Each cut-out shows its frame, art box and name; centred beneath the art, its tags in a lighter face, then a Character's Tier 1, Tier 2, Tier 3 and leader ability names, or an Ace's effect name and full effect text. A Character's base Attack and Defense sit in the bottom-right corner as `2/3`.
- **PNG, JPEG and WebP art all print.** The PDF library reads only PNG and JPEG, so images are converted and scaled to about 300 dpi at card size before they are drawn, which also keeps the PDF small.
- **A rules PDF.** A new `npm run rules:pdf` writes the rules in `docs/rules.md` as a PDF in the same style, with the rules version on its title block, the sections in order, and lists, bold and italic kept. It accepts `--out <file.pdf>` and `--paper a4|letter`, and writes `dist/samizdat-rules.pdf` by default.
- **BREAKING (tooling output only):** the set print sheet PDF is no longer pure black on white, and it is no longer text-only. The Markdown sheet is unchanged.
- The set-format docs and the README section on the print sheet are updated.

**Out of scope:**
- Any text on the previews.
- Ability and effect text, timing, tags and flavor on the cut-outs. Four abilities of up to 600 characters don't fit on a playing card legibly; the cut-outs carry the ability names and the text reference keeps the full text.
- Card backs, bleed, and print-shop export settings (CMYK, PDF/X).
- Any change to the mobile app's look, its icon or its in-app Rules tab.
- Images in the Markdown print sheet.
- Generating either PDF from inside the app. Both stay build-time tooling.
- Changes to the set format, the zip or the content hash.
- An option to turn off the previews or the cut-out sheet, or to theme the PDFs per set.

## Capabilities

### New Capabilities
- `print-style`: the shared Samizdat look of every PDF the tooling writes: palette, typography, logo and wordmark, running header and footer, and heading treatment.
- `rules-print`: the printable PDF of the game rules generated from `docs/rules.md`, covering what it contains, its options and where it is written.

### Modified Capabilities
- `card-library`: card art is shown in a 4:3 landscape box across the card, under its name.
- `set-print-sheet`: the PDF adopts the print style instead of black-on-white text, gains a card preview beside each entry and a cut-out sheet of standard-size cards, and is no longer required to match the Markdown sheet for these images.

## Impact

- `scripts/print-pdf.ts`: restyled; gains the previews and the cut-out pages.
- `src/ui/card/CardView.tsx`: the art window becomes a full-width 4:3 box.
- New Node-only modules under `scripts/`: the shared print style (palette, fonts, logo drawing, header and footer) and the rules PDF renderer; a new `scripts/rules-pdf.ts` entry point and `rules:pdf` npm script.
- `scripts/set-pack.ts`: passes the set folder's image files to the PDF renderer.
- `src/sets/printSheet.ts`: the sheet model carries each card's frame and art paths for the PDF.
- New devDependency `sharp` to read WebP and to scale images. Build-time only; never bundled into the app, which stays offline.
- `docs/set-format/README.md`: print sheet section updated (art and frames now printed).
- Tests: `scripts/__tests__/print-pdf.test.ts`, `src/sets/__tests__/printSheet.test.ts`, and new tests for the rules PDF.
