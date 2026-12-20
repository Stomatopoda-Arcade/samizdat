# Design

## Context

`scripts/print-pdf.ts` renders the format-neutral `PrintSheet` model from `src/sets/printSheet.ts` with pdfkit, in black DejaVu Sans on white, and `scripts/set-pack.ts` calls it after `packSet` validates the set. `packSet` has already checked that every image `set.json` references exists, is at most 5 MiB and sniffs as PNG, JPEG or WebP, but it returns only paths, not bytes. pdfkit can embed PNG (with alpha) and JPEG, not WebP.

The rules live in `docs/rules.md` with `version` front matter. `src/rules/build.ts` (build-time only) parses them with `marked`'s lexer into the JSON the app bundles. The logo mark is `assets/logo/icon.svg`, a 200 × 200 viewBox of rects, circles and one cubic path, the typewriter key from the logo canvas. `dist/` is already gitignored. The app's `CardView` draws a frame stretched over the card (`contentFit="fill"`) and, before this change, art at 60 % of the card's width in a 5:7 window (`contentFit="cover"`).

## Goals / Non-Goals

**Goals:**
- One print-style module that both PDFs use, so the set sheet and the rules can't drift apart in look.
- The logo drawn from the same geometry as `assets/logo/icon.svg`, not a second hand-copied design that could diverge.
- Previews and cut-outs that read like the app's card at a glance: same frame behaviour, same art crop.
- Keep pdfkit, sharp and fonts in `scripts/` and devDependencies only.

**Non-Goals:**
- Byte-reproducible PDFs.
- A general Markdown-to-PDF renderer. The rules renderer draws only the token types `RENDERED_TYPES` already lists, the same subset the app draws.
- Pixel parity with the app's `CardView`. Previews and cut-outs are print layouts in the same spirit.

## Decisions

### 1. A shared `scripts/print-style.ts`
Exports the palette, font registration, page setup (paper, margins), `drawLogo(doc, x, y, size)`, `drawWordmark`, `drawTitleBlock`, `drawKeyBadgeHeading(doc, symbol, text, colour)`, and a running header and footer hook. Both `print-pdf.ts` and the new `rules-pdf.ts` start their documents through it.

*Why:* the spec makes the style one capability; one module makes that true in code.
*Alternative:* copying constants into each renderer is less code today but drifts by design.

### 2. Monospace face: DejaVu Sans Mono
Use DejaVu Sans Mono (regular, bold, oblique, and bold oblique for `***text***` in the rules) from the `dejavu-fonts-ttf` package already installed. It covers ♠ ♥ ♦ ♣, Latin, Greek and Cyrillic, so every piece of set text stays in one face and the existing unprintable-character check keeps working by just pointing at the new files.

*Why:* the logo canvas pairs the mark with Courier Prime, but Courier Prime has no suit symbols and no Cyrillic. Using it would need per-character font fallback and run splitting in pdfkit, which also breaks `heightOfString` measuring. DejaVu Sans Mono gives the typewriter feel with no new dependency.
*Alternative:* Courier Prime for the fixed ASCII wordmark only. Rejected for now: one more font package for one word. Easy to add later without changing the specs.

### 3. Logo drawn from `icon.svg`
`drawLogo` reads `assets/logo/icon.svg` at runtime, extracts its shapes (`rect`, `circle`, the `g` transform and its `path`), and draws them with pdfkit's `rect`, `circle`, `roundedRect`, `path` (SVG path data) and `transform`. A Jest test checks that the parser finds the expected shape count and colours, so a changed icon fails loudly instead of drawing wrong.

*Why:* one source of truth for the mark. The SVG is small and fixed in form, so a narrow parser for just these elements is less risk than a general SVG library.
*Alternative:* `svg-to-pdfkit` handles any SVG but is another dependency, rarely updated, for six shapes. Hard-coding the shapes duplicates the design.

### 4. Look of the pages
- Pages white, margins 18 mm. Footer: centred page number in ink, as `— 3 —`. Header from page 2: 14 pt logo, document title, a hairline key-ring rule.
- First page title block: 56 pt logo mark with `samizdat` wordmark, then the document title in bold, details beneath in the secondary style, a red rule.
- Section headings: a 20 pt key badge (key-ring outer circle, ink ring, key-face centre, symbol in the suit colour or ink), heading text bold, 1 pt press-red rule under it.
- Set card entries: each on a key-face `#F3EDDF` rounded panel with 3 mm padding; field labels bold, flavour italic. Contrast: ink on key face ≈ 15:1, red on white ≈ 5.3:1, both above 4.5:1.

### 5. Card previews and the cut-out sheet
Art sits in a 4:3 landscape **art box**, like trading card games, not a portrait window: a 5:7 window on a 5:7 card looked like a playing card printed on a playing card. `drawArtBox(doc, entry, images, x, y, w, h)` draws the art with pdfkit `cover` clipped to a rounded rect, or a key-face fill with the suit symbol. The app's `CardView` uses the same shape (decision 9).

**Preview** (120 × 90 pt ≈ 42 × 32 mm): just the art box, no frame, drawn in the top right of the entry's key-face panel. The entry's text column narrows by the preview's width plus a 3 mm gutter. For keep-together, the entry's height is the larger of its text height and the preview height.

**Cut-out:**
- Geometry in points: card 180 × 252 pt (63.5 × 88.9 mm), radius 8.5 pt (3 mm). Grid 3 × 3 with no gutter, so neighbouring cards share cut lines, centred on the page (540 × 756 pt fits A4 595 × 842 and Letter 612 × 792). Cut marks: 0.25 pt ink lines, 9 pt long, in the margin beyond the grid, one at each column and row edge. With no gutter, a cut never crosses another card.
- Each card is clipped to its rounded rect. Layers: white fill → frame image stretched to fill (or default frame: 3 pt suit-colour inset border, suit symbol top-left and bottom-right) → name → art box → labels.
- Cut-out layout, top to bottom inside a 12 pt inset: name (bold, 9 pt, centred within a 24 pt side inset that clears the default frame's corner symbols, one line, shrinking to fit down to 7 pt, then wrapping to two lines) → art box across the 156 pt inner width at 4:3 (156 × 117 pt) → the tags, comma-separated, in regular muted type (shrinking to 6 pt, then wrapping) → for Characters, the four ability-name lines; for Aces, `Effect` and the effect name if any, then the full effect text in regular 7 pt, wrapping (Aces have room as they show no stats or tiers, and the effect is the whole card). Every line is centred. A Character's base Attack and Defense sit in the bottom-right corner as bold 11 pt `2/3`, right-aligned 24 pt in from the edge so they clear the default frame's corner symbol; the art box shrinks (still 4:3) when the text above them needs room. Moving the stats to the corner, like trading card games, frees a line for the tags. Labels sit on a white panel at 85 % opacity so they stay legible on any frame.
- Ability lines are labelled `Tier 1`, `Tier 2`, `Tier 3` and `Leader`, as the spec's scenario reads. Ability names are at most 48 characters, so the longest line is 55 characters. Each line shrinks to fit the 156 pt text width from 7 pt down to 6 pt and wraps to a second line below that (5 pt proved too small to read in print). If the labels then need more height, the art box shrinks, keeping 4:3. Budget at the cut-out's 13 pt top and 20 pt bottom insets: 13 + 11 + 7 + 117 + 8 + 5 × 9 + 20 = 221 pt of 252, leaving room for a wrapped name.
- Cut-out pages have no running header: on Letter the grid leaves only 18 pt above and below. The page number is drawn at 7 pt in the bottom band, centred under the grid's middle column, between the cut marks. (Right of the grid would run off A4 once page numbers reach two digits.)
- The cut-out sheet starts on a new page after the reference. Order comes from walking the sheet sections, so it matches the reference.

### 6. The sheet model carries image paths and a cut-out summary
`SheetEntry` gains `art?: string` and `cutout: { stats?: { attack: number; defense: number }; lines: { label: string; name?: SheetText }[]; text?: SheetText }` (tags come from the entry's own `tags`), and `SheetSection` gains `frame?: string`, filled in by `buildPrintSheet` from `image`, `frames`, the ability names and the Ace's effect name. The paths are not set text, so `sheetTexts` and the Markdown renderer ignore them; the cut-out names are the same `SheetText`s the fields already hold, so the glyph check still sees them once. The model stays pure and Jest-testable.

### 7. Images through sharp
`renderPdf(sheet, paper, readImage)` gains a reader `(path) => Uint8Array`. Before drawing, a `prepareImages` step loads each distinct path once with `sharp`, rotates per EXIF, crops art to 4:3 at 660 × 495 px (the 156 × 117 pt art box at about 300 dpi; `fit: 'cover'`, never enlarging) and resizes frames to exactly 750 × 1050 (`fit: 'fill'`, matching the app's stretch), and outputs PNG when the image has alpha and JPEG (quality 88) otherwise. pdfkit then embeds Buffers it can read. `set-pack.ts` passes a reader over the set folder; the files were already validated by `packSet`.

*Why:* sharp is the de-facto Node image library, decodes WebP, and downscaling keeps a nine-card set's PDF in the low megabytes.
*Alternatives:* `@jsquash/webp` (WASM) decodes WebP but needs a separate resizer and PNG encoder. Leaving images at full size makes 5 MiB images bloat the PDF and still doesn't handle WebP.

### 8. Rules PDF from marked tokens
`scripts/rules-pdf.ts` (CLI) and `scripts/rules-pdf-render.ts` (renderer). The renderer reuses `buildRules` from `src/rules/build.ts`, which already parses front matter, splits sections and prunes tokens to the rendered subset, so the PDF shows exactly what the app shows. Block tokens map to: heading depth 2 → key-badge heading numbered by section; depth 3+ → bold sub-heading; paragraph → text; list → items with `•` or `n.` and an 14 pt indent per level. Inline `strong`, `em` and `codespan` become pdfkit runs with `continued: true` in bold, oblique and bold (pdfkit can't shade a run inside wrapped text). pdfkit may break a line between two runs, so punctuation straight after a run is moved onto it (`**phases**,` stays together). Before each heading, measure the heading plus the next block's first line and add a page if it doesn't fit. A `raw` fallback token prints its raw text, as the app does.

*Why:* one parser for the app and the PDF, so the rules can't diverge.
*CLI:* `util.parseArgs` with `--out` and `--paper`, same usage and exit-code conventions as `set:pack`. Default output `dist/samizdat-rules.pdf` (gitignored), so the PDF isn't committed and can't go stale against `docs/rules.md`.

### 9. The app's art box
`CardView`'s art window becomes `width: '100%'`, `aspectRatio: 4 / 3`, still `contentFit="cover"` with the suit symbol as fallback, so the app and the printed cards show art the same way. The set-format docs recommend 1200 × 900 px art; existing portrait art still works, cropped top and bottom.

## Risks / Trade-offs

- [sharp is a native module; its prebuilt binary might fail to install on some machine or on EAS] → It's a devDependency used only by `set:pack`; EAS runs `set:demo` with `--no-print`, which never loads it. Load sharp lazily inside `prepareImages` so `--no-print` never touches it.
- [The scripts run under `tsx --conditions=import` (needed for ES-module-only `cborg`), and tsx 4.23 then breaks `require` of JSON files, which sharp does for its own package.json] → `loadSharp` puts that file, parsed, in the module cache before requiring sharp's CommonJS build. Remove the workaround once tsx is fixed.
- [Under Jest, marked drops emphasis that follows a code span in the same paragraph; tsx parses it correctly] → Only the tests see it; the rules fixture puts emphasis before code spans.
- [Mixed-style inline runs with `continued: true` measure poorly in pdfkit] → Measure a block as the plain concatenated string in the regular face; bold DejaVu Sans Mono has the same advance width, so line breaks match.
- [The icon SVG gains an element the narrow parser doesn't know] → The parser throws on unknown elements and a test covers the current file.
- [Frames designed for screen may look dark when printed] → Accepted: the creator chose the frame. The text reference stays legible regardless.
- [On Letter the 18 pt band above and below the grid is near many printers' unprintable edge, so cut marks there may be clipped] → Side cut marks (36 pt margin) always print, and either pair locates every line. Accepted.
- [Printers scale "to fit" by default, shrinking cards] → `docs/set-format/README.md` tells creators to print at 100 % / actual size.
- [Default page breaks leave widowed list items in rules] → Acceptable; only headings are kept with content by spec.
- [Sets made for the old 5:7 window lose the top and bottom of their art] → Expected: the crop is centred, and the docs now give the 4:3 size. The set format itself doesn't change, so no set needs repacking.

## Migration Plan

Tooling only. `set:pack` writes the same three files as before; the PDF looks different and is longer. The new `rules:pdf` script is additive. Roll back by reverting the scripts and removing `sharp`.

## Open Questions

- Whether to switch the wordmark to Courier Prime to match the logo canvas exactly (Decision 2). Can be added later without changing the specs or tasks' structure.
