# Tasks

## 1. Setup

- [x] 1.1 Add `pdfkit`, `@types/pdfkit`, `fontkit` and `dejavu-fonts-ttf` as devDependencies (`npx expo install --dev` or `npm i -D`). Verify that `npm install` succeeds and that `node_modules/dejavu-fonts-ttf/ttf/DejaVuSans.ttf` and `DejaVuSans-Bold.ttf` exist.
- [x] 1.2 Move `SUIT_SYMBOL`/`SUIT_LABEL` into `src/sets/` and re-export them from `src/ui/card/suits.ts`. Verify with `npx tsc --noEmit` and the existing `CardView` tests.

## 2. Sheet model and Markdown

- [x] 2.1 Extend `PackResult` in `src/sets/pack.ts` with the validated `manifest`. Verify with a new assertion in `src/sets/__tests__/pack.test.ts`.
- [x] 2.2 Implement `buildPrintSheet(manifest, contentHash)` in `src/sets/printSheet.ts`: the header with the short hash, suit order, Characters before Aces in manifest order, default stats and the default Ace timing. Verify with `src/sets/__tests__/printSheet.test.ts`, covering the Card order, Character entries, Ace entries and Set header scenarios.
- [x] 2.3 Implement `escapeMarkdown` and `renderMarkdown(sheet)`. Verify with tests that render the output with `marked` and check that `Deal **2** damage_now` and multi-line text come back literally, with line breaks kept.

## 3. PDF

- [x] 3.1 Implement `scripts/print-pdf.ts` (pdfkit + DejaVu Sans): A4/Letter, black on white, keep-entry-together page breaks. Verify with a Node-environment Jest test that checks the `%PDF-` header, the `/MediaBox` for both paper sizes and more than one page for a long synthetic set.
- [x] 3.2 Implement the glyph-coverage check with fontkit that returns `{ card, field, chars }` warnings. Verify with a test where emoji in flavor text produces one warning and Cyrillic and suit symbols produce none.

## 4. Pack script and docs

- [x] 4.1 Update `scripts/set-pack.ts` to use `util.parseArgs` with `--out`, `--no-print` and `--paper a4|letter`, and to write `<target>.md`/`.pdf` after the zip, only for valid sets, printing the paths and any warnings. Verify by running `npm run set:pack -- sets/demo --out <scratch>/demo.zip`, `--no-print`, `--paper letter`, `--paper a3` (exit 2), and an invalid copy of the demo set (exit 1, no sheets).
- [x] 4.2 Add `--no-print` to the `set:demo` script in `package.json`. Verify that `npm run set:demo` writes only `assets/sets/demo.zip` and that the zip is byte-identical to the previous one (`git status` is clean).
- [x] 4.3 Add a "Printing a set" section to `docs/set-format/README.md` (outputs, options, the text-only and emoji limits) and mention the sheet under "Packing a set". Verify that `src/sets/__tests__/docs.test.ts` still passes and the commands shown run as written.

## 5. Integration

- [x] 5.1 Open the demo set's generated PDF and Markdown and check that all 8 Characters and 4 Aces appear with suit symbols, that the two formats match, and that no entry splits across a page break. Then run `npx expo lint`, `npx tsc --noEmit` and `npm test`, all clean.

## Workflow follow-up

- Archive the change after review, which syncs `set-print-sheet` into `openspec/specs/`.
