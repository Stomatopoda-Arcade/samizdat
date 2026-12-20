# Tasks

## 1. Setup

- [x] 1.1 Add `sharp` as a devDependency (`npx expo install -- --save-dev sharp`, falling back to `npm i -D sharp`). Verify that `npm install` succeeds and `node -e "require('sharp')"` loads it, and that `node_modules/dejavu-fonts-ttf/ttf/DejaVuSansMono.ttf`, `-Bold.ttf` and `-Oblique.ttf` exist.

## 2. Shared print style

- [x] 2.1 Create `scripts/print-style.ts` with the palette, DejaVu Sans Mono font registration, paper sizes and margins, and a `newDocument({ title, paper })` helper. Verify with `npx tsc --noEmit`.
- [x] 2.2 Implement the narrow `icon.svg` parser and `drawLogo(doc, x, y, size)` (Design 3). Verify with a Jest test in `scripts/__tests__/print-style.test.ts` that parses `assets/logo/icon.svg` into the expected shapes and colours, and that an unknown element throws.
- [x] 2.3 Implement `drawTitleBlock` (logo, `samizdat` wordmark, title, details, red rule), `drawKeyBadgeHeading`, the running header from page 2 and the footer page number, with a way for a page to opt out of the header. Verify with a test that a three-page document has the document title in the content streams of pages 2 and 3 but not in a header on page 1, and with a contrast test over the palette pairs the design uses (each ≥ 4.5:1).
- [x] 2.4 Switch the unprintable-character check in `scripts/print-pdf.ts` to the DejaVu Sans Mono files. Verify the existing emoji/Cyrillic warning tests still pass.

## 3. Set print sheet restyle

- [x] 3.1 Rebuild the text reference in `scripts/print-pdf.ts` on the print style: title block, key-badge suit headings in suit colours (red for Hearts and Diamonds, ink for Spades and Clubs), card entries on key-face panels, keep-together page breaks kept. Verify with the existing `print-pdf.test.ts` (MediaBox per paper size, multi-page for a long set) plus a check that the PDF uses `#C8321E` and no longer only black.

## 4. Card previews and cut-out sheet

- [x] 4.1 Add `art` and `cutout` to `SheetEntry` and `frame` to `SheetSection` in `src/sets/printSheet.ts` (Design 6), ignored by `sheetTexts` and `renderMarkdown`. Verify with `printSheet.test.ts`: paths appear in the model, a Character's cut-out has stats and four labelled ability names, an Ace's has its effect name or none, and the Markdown output for the demo set is unchanged.
- [x] 4.2 Implement `prepareImages` with lazily loaded sharp (EXIF rotate, resize art to fit 750 × 1050, frames to exactly 750 × 1050, PNG when alpha else JPEG). Verify with tests on generated fixtures: a WebP decodes, a transparent PNG stays PNG with alpha, a 3000 × 4200 image comes out at 750 × 1050.
- [x] 4.3 Implement `drawCard` (Design 5) with the frame or default frame and art `cover` in the 5:7 window or the suit symbol, and draw a label-free preview in each entry's panel, narrowing the text column and keeping entry and preview together. Verify with tests that every entry page draws one 90 × 126 pt clipped card per entry, that no preview carries text, and that a long entry still moves whole to the next page when it fits on one.
- [x] 4.4 Draw the cut-out sheet (Design 5): 63.5 × 88.9 mm rounded cards, 3 × 3 centred grid, cut marks outside the grid, no header, page number beside the grid; name, Character stats and T1/T2/T3/LDR ability names shrinking to fit, Ace effect name, no ability text. Verify with tests that an 11-card set adds 2 cut-out pages, each card's clip rectangle is 180 × 252 pt on both A4 and Letter, every cut mark lies outside every card rectangle, a 48-character ability name stays within the card, and no ability text appears on those pages.
- [x] 4.5 Change `renderPdf` to take a `readImage` reader, and pass one over the set folder from `scripts/set-pack.ts`. Verify by running `npm run set:pack -- sets/demo --out <scratchpad>/demo.zip` and `--paper letter`, and that `--no-print` runs without loading sharp.
- [x] 4.6 Update `docs/set-format/README.md`: the print sheet now has a card preview beside each entry and a cut-out sheet of standard-size cards with frames, art, stats and ability names, print at 100 % / actual size, and remove "text only, no art or frames". Verify `src/sets/__tests__/docs.test.ts` passes and the commands shown run as written.

## 5. Rules PDF

- [x] 5.1 Implement `scripts/rules-pdf-render.ts`: render `buildRules` output with the print style, numbered key-badge section headings, sub-headings, paragraphs, nested ordered and unordered lists, bold, italic and inline code runs, and headings kept with their next line. Verify with tests on a small Markdown fixture: `**Leader**` produces bold text without asterisks, an ordered list numbers 1, 2, 3, the version shows on page 1, and a heading forced to a page end moves to the next page.
- [x] 5.2 Add `scripts/rules-pdf.ts` and the `rules:pdf` npm script with `--out` (default `dist/samizdat-rules.pdf`) and `--paper a4|letter`, usage and exit 2 for bad options, exit 1 with the parser's message for invalid front matter. Verify by running the command with no options, `--paper letter`, `--out <scratchpad>/rules.pdf`, `--paper a3` (exit 2, nothing written).
- [x] 5.3 Document `npm run rules:pdf` where the rules build is documented (README or `docs/`), and verify the documented command runs as written.

## 6. Integration

- [x] 6.1 Render the demo set PDF and the rules PDF to page images (osascript JXA + PDFKit) on A4 and Letter and check: logo and wordmark on page 1, headers from page 2, key badges, suit colours, no entry split across pages, a preview beside each of the 12 demo entries, all 12 demo cards with their frames and ability names in the cut-out grid, cut marks clear of cards, and a cut-out measuring 63.5 × 88.9 mm. Then run `npx expo lint`, `npx tsc --noEmit` and `npm test`, all clean.

## 7. Art box and centred labels (review feedback)

- [x] 7.1 Replace the 5:7 art window in `scripts/print-pdf.ts` with a 4:3 art box (156 × 117 pt across the cut-out under the name), make the entry preview the art box alone (120 × 90 pt, no frame), centre the cut-out's stats and ability lines, and crop art to 660 × 495 in `prepareImages`. Verify with updated tests in `print-pdf.test.ts` and `print-images.test.ts`: previews are 120 × 90 with no frame symbols, label lines are drawn centred, a portrait image comes out 660 × 495.
- [x] 7.2 Change `src/ui/card/CardView.tsx`'s art window to a full-width 4:3 box. Verify with a `CardView` test on the art box's style, and the existing frame/art tests.
- [x] 7.3 Update `docs/set-format/README.md` image guidance (4:3 art box, 1200 × 900 px art; frames stay 5:7). Verify `docs.test.ts` passes.
- [x] 7.4 Re-render the demo and art sets on A4 and Letter and check centred labels, landscape art boxes on cut-outs and as previews; then `npx expo lint`, `npx tsc --noEmit` and `npm test`, all clean.
- [x] 7.5 Show an unnamed Ace effect's text on its cut-out (review feedback: Barricade was blank). Verify with `printSheet.test.ts` and `print-pdf.test.ts` cases for an unnamed effect, and by re-rendering the demo set.
- [x] 7.6 Rework the cut-out text (review feedback): Attack/Defense as `2/3` in the bottom-right corner, the tags comma-separated in the lighter face where the stats were, and an Ace's full effect text under its effect line. Verify with `printSheet.test.ts` (numeric stats, effect text) and `print-pdf.test.ts` (text order, tags in the regular face and centred, stats bold in the corner, Aces with and without effect names), and by re-rendering the demo and art sets.

## Workflow follow-up

- Archive the change after review, which syncs `print-style`, `rules-print`, `set-print-sheet` and `card-library` into `openspec/specs/`.
