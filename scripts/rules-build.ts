/**
 * Writes assets/rules/rules.json from docs/rules.md, the single source of the game rules. The
 * app bundles the JSON, so it reads the rules offline with no Markdown parser.
 *
 *   npm run rules:build
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import { buildRules } from '../src/rules/build';

const root = join(__dirname, '..');
const source = join(root, 'docs', 'rules.md');
const target = join(root, 'assets', 'rules', 'rules.json');

const rules = buildRules(readFileSync(source, 'utf8'));
mkdirSync(dirname(target), { recursive: true });
writeFileSync(target, `${JSON.stringify(rules, null, 2)}\n`);
console.log(`✓ Wrote ${target}: version ${rules.version}, ${rules.sections.length} sections`);
