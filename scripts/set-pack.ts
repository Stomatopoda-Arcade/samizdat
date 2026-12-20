/**
 * Validates a Samizdat set folder, packs it into a reproducible zip and writes a printable
 * sheet of its cards beside the zip, as Markdown and PDF.
 *
 *   npm run set:pack -- <folder> [--out <file.zip>] [--no-print] [--paper a4|letter]
 *
 * Prints every problem found, or the files written and the set's content hash. Exits with
 * status 1 if the set is invalid (writing nothing) and 2 for bad arguments.
 */
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

import { shortHash } from '../src/sets/hash';
import { packSet } from '../src/sets/pack';
import { buildPrintSheet, renderMarkdown } from '../src/sets/printSheet';
import { formatIssue } from '../src/sets/validate';
import { PAPER_SIZES, renderPdf, unprintableCharacters, type PaperSize } from './print-pdf';

function usage(): never {
  console.error(
    'Usage: npm run set:pack -- <set folder> [--out <file.zip>] [--no-print] [--paper a4|letter]',
  );
  process.exit(2);
}

function parse() {
  try {
    return parseArgs({
      allowPositionals: true,
      allowNegative: true,
      options: {
        out: { type: 'string' },
        print: { type: 'boolean', default: true },
        paper: { type: 'string', default: 'a4' },
      },
    });
  } catch {
    usage();
  }
}

const { values, positionals } = parse();
if (positionals.length !== 1) usage();
if (!PAPER_SIZES.includes(values.paper as PaperSize)) usage();
const paper = values.paper as PaperSize;

const folder = resolve(positionals[0]!);
if (!existsSync(folder) || !statSync(folder).isDirectory()) {
  console.error(`Not a folder: ${folder}`);
  process.exit(2);
}
const target = resolve(values.out ?? join(dirname(folder), `${basename(folder)}.zip`));
// The sheets share the zip's name: `release.zip` → `release.md`, `release.pdf`.
const sheetBase = target.replace(/\.zip$/i, '');

/** Reads a file of the set by its path in `set.json`, or null if there is none. */
function readSetFile(path: string): Uint8Array | null {
  const file = join(folder, ...path.split('/'));
  return existsSync(file) && statSync(file).isFile() ? new Uint8Array(readFileSync(file)) : null;
}

async function main() {
  const result = packSet(readSetFile);
  if (!result.ok) {
    console.error(`✗ ${result.issues.length} problem${result.issues.length === 1 ? '' : 's'}:`);
    for (const issue of result.issues) console.error(`  - ${formatIssue(issue)}`);
    process.exit(1);
  }
  writeFileSync(target, result.zip);
  const count = `${result.files.length} file${result.files.length === 1 ? '' : 's'}`;
  console.log(`✓ Packed ${count} into ${target}`);

  if (values.print) {
    const sheet = buildPrintSheet(result.manifest, result.contentHash);
    writeFileSync(`${sheetBase}.md`, renderMarkdown(sheet));
    console.log(`✓ Wrote the print sheet to ${sheetBase}.md`);
    // packSet has already checked that every referenced image exists and is valid.
    const readImage = (path: string) => readSetFile(path)!;
    writeFileSync(`${sheetBase}.pdf`, await renderPdf(sheet, paper, { readImage }));
    console.log(
      `✓ Wrote the print sheet to ${sheetBase}.pdf (${paper === 'a4' ? 'A4' : 'US Letter'})`,
    );
    for (const w of unprintableCharacters(sheet)) {
      const where = w.card ? `${w.card} ${w.field}` : w.field;
      console.warn(`⚠ ${where}: characters the PDF can't show: ${w.chars.join(' ')}`);
    }
  }

  console.log(`  Content hash: ${result.contentHash}`);
  console.log(`  Shown in the app as: ${shortHash(result.contentHash)}`);
}

main().catch((error: unknown) => {
  console.error(`✗ ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});
