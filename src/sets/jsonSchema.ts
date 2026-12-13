import { z } from 'zod';

import { SET_FORMAT_VERSION, setManifestSchema } from './schema';

/**
 * The JSON Schema for `set.json`, generated from the zod schema. It describes the input form
 * (base stats are optional). Rules that span fields, such as unique card ids, suit balance and
 * images existing, are checked by Samizdat and `set:pack` but can't be expressed here.
 */
export function setJsonSchema(): Record<string, unknown> {
  return {
    ...z.toJSONSchema(setManifestSchema, { io: 'input', target: 'draft-2020-12' }),
    title: `Samizdat set manifest (format version ${SET_FORMAT_VERSION})`,
  };
}
