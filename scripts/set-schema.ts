/**
 * Writes docs/set-format/set.schema.json from the zod schema the app uses, so editors can
 * validate set.json while it is written.
 *
 *   npm run set:schema
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { setJsonSchema } from '../src/sets/jsonSchema';

const target = join(__dirname, '..', 'docs', 'set-format', 'set.schema.json');
writeFileSync(target, `${JSON.stringify(setJsonSchema(), null, 2)}\n`);
console.log(`✓ Wrote ${target}`);
