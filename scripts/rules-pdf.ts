/**
 * Writes the game rules in docs/rules.md as a printable PDF in the Samizdat print style.
 *
 *   npm run rules:pdf -- [--out <file.pdf>] [--paper a4|letter]
 *
 * Writes dist/samizdat-rules.pdf by default. Exits with status 1 if the rules can't be parsed
 * (writing nothing) and 2 for bad arguments.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

import { buildRules } from '../src/rules/build';

import { PAPER_SIZES, type PaperSize } from './print-style';
import { renderRulesDocument } from './rules-pdf-render';

const root = join(__dirname, '..');
const source = join(root, 'docs', 'rules.md');

function usage(): never {
  console.error('Usage: npm run rules:pdf -- [--out <file.pdf>] [--paper a4|letter]');
  process.exit(2);
}

function parse() {
  try {
    return parseArgs({
      options: {
        out: { type: 'string' },
        paper: { type: 'string', default: 'a4' },
      },
    });
  } catch {
    usage();
  }
}

const { values } = parse();
if (!PAPER_SIZES.includes(values.paper as PaperSize)) usage();
const paper = values.paper as PaperSize;
const target = resolve(values.out ?? join(root, 'dist', 'samizdat-rules.pdf'));

async function main() {
  const rules = buildRules(readFileSync(source, 'utf8'));
  const pdf = await renderRulesDocument(rules, paper);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, pdf);
  console.log(
    `✓ Wrote the rules to ${target} (${paper === 'a4' ? 'A4' : 'US Letter'}): version ${rules.version}`,
  );
}

main().catch((error: unknown) => {
  console.error(`✗ ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});
