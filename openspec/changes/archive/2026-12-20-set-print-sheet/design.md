# Design

## Context

`scripts/set-pack.ts` reads a set folder, calls `packSet` (`src/sets/pack.ts`) and writes the zip. `packSet` parses and validates `set.json` with the app's own schema (`src/sets/schema.ts`, `src/sets/validate.ts`), but it returns only the zip bytes, content hash and file list, not the parsed manifest. The schema fills in defaults (`DEFAULT_BASE_ATTACK`, `DEFAULT_BASE_DEFENSE`). `SUITS` gives the canonical suit order. `src/ui/card/suits.ts` holds the suit symbols and labels, but it lives in the UI layer.

The scripts run under `tsx` on Node. Jest runs with the `jest-expo` preset. `marked` is already a devDependency, used for the rules build. The app must stay offline, and nothing under `scripts/` is bundled into the app.

## Goals / Non-Goals

**Goals:**
- One source of truth for the sheet's content and order, so the Markdown and the PDF cannot drift apart.
- Keep the PDF library out of anything Metro could bundle.
- Make the Markdown sheet testable in Jest without a PDF library.

**Non-Goals:**
- Byte-for-byte reproducible PDFs. The zip stays reproducible, but the sheet is a convenience output and is not hashed.
- A creator-editable template file or a theming system.
- Converting the Markdown into the PDF (no HTML or headless browser step).

## Decisions

### 1. A format-neutral sheet model, rendered twice
`src/sets/printSheet.ts` exports `buildPrintSheet(manifest, contentHash)`. It returns a plain model: a header (name, version, universe, short hash, optional description, authors and license) and an ordered list of suit sections, each holding card entries with labelled fields. Defaults and the default Ace timing ("Your Main Phase.") are filled in here. `renderMarkdown(sheet)`, in the same module, turns the model into a string. The PDF renderer is a separate Node-only module that walks the same model.

*Why:* "templated" means one fixed layout for every set. A small typed model plus two renderers gives that layout without a templating engine, and keeps the two formats identical, as the spec requires.
*Alternatives:* a Mustache or Handlebars template file is a new dependency, and its escaping is aimed at HTML, not Markdown. Rendering the PDF from the Markdown would need an HTML step and a headless browser (Puppeteer), which is large and slow.

Suit labels and symbols move from `src/ui/card/suits.ts` to `src/sets/` (re-exported from the UI path) so the model doesn't import UI code.

### 2. `packSet` returns the validated manifest
Add `manifest` to the `ok: true` branch of `PackResult`. The script passes it and `contentHash` to `buildPrintSheet`.

*Why:* the sheet must use exactly the validated and defaulted data the app would install. Re-parsing in the script would duplicate logic.

### 3. Markdown escaping
Every piece of set text goes through `escapeMarkdown`. It always backslash-escapes the characters that start inline markup (`` \ ` * _ [ ] < > & ~ | # ``). At the start of a line it also escapes block markers: `>`, `+`, `=`, `-`, and the `.` or `)` after a list number. Text that follows other content on its line, such as a heading marker or `**Version:**`, skips the line-start escapes on its first line (`midLine`), so a version like `3.7.0` stays readable in the raw file. Each `\n` becomes a hard line break (a trailing backslash), and leading spaces become `&nbsp;` so indentation survives. Tests render the output with `marked` and check that the visible text equals the original string.

*Why:* the spec requires that markup is shown literally. Escaping by context keeps the raw `.md` readable while staying correct in CommonMark.

### 4. PDF with pdfkit and a bundled DejaVu Sans
`scripts/print-pdf.ts` uses `pdfkit` (a devDependency) to write the PDF from the sheet model. Page size is A4 or LETTER, with fixed margins and black text. Each card entry is measured with `heightOfString` before it is drawn. If it doesn't fit on the rest of the page, a new page starts first. An entry taller than a full page simply flows across pages.

The font is DejaVu Sans, regular and bold, from the `dejavu-fonts-ttf` npm package (a devDependency with a permissive Bitstream Vera-derived license). The script loads it by path. It covers ♠ ♥ ♦ ♣, Latin, Greek and Cyrillic. The 14 standard PDF fonts can't print suit symbols or Cyrillic.

*Alternatives:* `pdf-lib` has no text wrapping, so we would have to write our own layout. jsPDF is aimed at browsers. Committing the TTF files to the repository also works, and is the fallback if the npm package proves unreliable.

### 5. Unprintable-character warnings
Before rendering, the script opens the fonts with `fontkit`'s `create` (pdfkit's own font library, added as a direct devDependency) and checks each field's code points with `hasGlyphForCodePoint`. Each field with missing glyphs produces a warning, `⚠ <card id> <field>: characters the PDF can't show: …`, and packing still succeeds. Emoji are the usual case.

*Why:* a font fallback chain (for example Noto Emoji) needs pdfkit text split into runs per font, which is a lot of complexity for a rare case. A warning is honest and cheap.

### 6. CLI shape
`set-pack.ts` gains `--no-print` and `--paper a4|letter`. The current hand-rolled argument parsing grows to use Node's built-in `util.parseArgs`, which needs no new dependency. Sheet paths come from the zip target: `target` without `.zip`, plus `.md` or `.pdf`. The sheets are written only after the zip is written. Each sheet's path is printed on its own `✓` line. `set:demo` adds `--no-print`.

## Risks / Trade-offs

- [fontkit and pdfkit's other dependencies ship only as ES modules, which Jest can't load as is] → They are added to the `transformIgnorePatterns` allowlist in `package.json`, so Babel compiles them for the PDF tests.

- [pdfkit and DejaVu get pulled into the app bundle by mistake] → They are imported only from `scripts/`. `src/sets/printSheet.ts` stays free of Node and PDF imports. Lint and typecheck cover `src/`, and a review checks that no `src/` file imports `scripts/`.
- [The PDF is hard to assert on in Jest] → The PDF test checks only structure: it starts with `%PDF-`, its `/MediaBox` matches the paper size, and it has more than one page for a long synthetic set. Content is checked on the model, and the Markdown tests cover content. A manual check of the demo set's PDF is a task.
- [Fonts add install weight] → DejaVu TTFs are about 1–2 MB and are devDependencies only, so they never reach players.
- [Very long ability text (600 chars × 4) overflows a page] → Entries taller than a page flow across pages. This is allowed by the spec ("whenever the entry fits").

## Migration Plan

This changes developer tooling only. Existing `set:pack` calls gain two extra output files. Creators who don't want them add `--no-print`. To roll back, revert the script change.
