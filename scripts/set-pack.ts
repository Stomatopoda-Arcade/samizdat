/**
 * Validates a Samizdat set folder and packs it into a reproducible zip.
 *
 *   npm run set:pack -- <folder> [--out <file.zip>]
 *
 * Prints every problem found, or the zip path and the set's content hash. Exits with status 1
 * if the set is invalid.
 */
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';

import { shortHash } from '../src/sets/hash';
import { packSet } from '../src/sets/pack';
import { formatIssue } from '../src/sets/validate';

function usage(): never {
  console.error('Usage: npm run set:pack -- <set folder> [--out <file.zip>]');
  process.exit(2);
}

const args = process.argv.slice(2);
const outIndex = args.indexOf('--out');
const out = outIndex >= 0 ? args[outIndex + 1] : undefined;
if (outIndex >= 0 && !out) usage();
const positional = args.filter((_, i) => outIndex < 0 || (i !== outIndex && i !== outIndex + 1));
if (positional.length !== 1) usage();

const folder = resolve(positional[0]!);
if (!existsSync(folder) || !statSync(folder).isDirectory()) {
  console.error(`Not a folder: ${folder}`);
  process.exit(2);
}
const target = resolve(out ?? join(dirname(folder), `${basename(folder)}.zip`));

try {
  const result = packSet((path) => {
    const file = join(folder, ...path.split('/'));
    return existsSync(file) && statSync(file).isFile() ? new Uint8Array(readFileSync(file)) : null;
  });
  if (!result.ok) {
    console.error(`✗ ${result.issues.length} problem${result.issues.length === 1 ? '' : 's'}:`);
    for (const issue of result.issues) console.error(`  - ${formatIssue(issue)}`);
    process.exit(1);
  }
  writeFileSync(target, result.zip);
  const count = `${result.files.length} file${result.files.length === 1 ? "" : "s"}`;
  console.log(`✓ Packed ${count} into ${target}`);
  console.log(`  Content hash: ${result.contentHash}`);
  console.log(`  Shown in the app as: ${shortHash(result.contentHash)}`);
} catch (error) {
  console.error(`✗ ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}
