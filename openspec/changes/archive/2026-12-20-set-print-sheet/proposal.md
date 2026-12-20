# Proposal

## Why

Some players want to play without a phone at the table, or simply prefer paper. Today the only way to read a set's abilities is the Samizdat app. The pack script already reads and validates every set, so it can also write a printable reference sheet of the set's cards at no extra cost to set creators.

## What Changes

- `npm run set:pack` writes two more files next to the zip: a Markdown **print sheet** (`<name>.md`) and a PDF of the same content (`<name>.pdf`). Both list every card in the set with its suit, base stats, abilities, leader ability, Ace timing and effect, tags and flavor.
- Both files come from the validated manifest and one fixed template. Defaults are filled in, such as 0 Attack, 1 Defense and the default Ace timing, so the sheet shows what the app shows.
- The sheet is generated only when the set is valid. An invalid set still prints its problems and writes nothing.
- New options: `--no-print` skips the sheet, and `--paper a4|letter` picks the PDF page size (default A4).
- `npm run set:demo` passes `--no-print` so EAS builds don't generate the sheet.
- The set-format docs (`docs/set-format/README.md`) describe the print sheet.

**Out of scope:**
- Card art and suit frame images. The sheet is text only so it prints cheaply in black and white.
- Card-sized proxies or cut-out layouts. The sheet is a reference list, not replacement cards.
- Generating or exporting a print sheet from inside the mobile app. The app stays as it is.
- Rules text. The game rules already live in `docs/rules.md`.
- Changes to the zip, the set format or the content hash.

## Capabilities

### New Capabilities
- `set-print-sheet`: the printable Markdown and PDF reference of a set's cards that the set tooling generates beside the set archive, covering what it contains, how it is ordered and when it is written.

### Modified Capabilities
<!-- None: the set format and the archive are unchanged. -->

## Impact

- `scripts/set-pack.ts`: writes the two new files and parses the new options.
- New pure module under `src/sets/` that builds the print sheet from a validated manifest, with Jest tests.
- New devDependency for PDF writing (pdfkit) and a bundled Unicode font for suit symbols and non-Latin text. These are build-time tools only and are never bundled into the app, so the app stays offline.
- `package.json`: `set:demo` gains `--no-print`.
- `docs/set-format/README.md`: new section on the print sheet.
