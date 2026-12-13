/// <reference types="node" />
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import Ajv2020 from 'ajv/dist/2020';

import { setJsonSchema } from '../jsonSchema';
import { packSet } from '../pack';
import { manifest } from '@/test/setFixtures';

const ROOT = join(__dirname, '..', '..', '..');
const DOCS = join(ROOT, 'docs', 'set-format');
const readJson = (path: string) => JSON.parse(readFileSync(path, 'utf8'));

function validator() {
  const ajv = new Ajv2020({ allErrors: true, strict: true });
  return ajv.compile(readJson(join(DOCS, 'set.schema.json')));
}

function readmeExample(): unknown {
  const readme = readFileSync(join(DOCS, 'README.md'), 'utf8');
  const blocks = [...readme.matchAll(/```json\n([\s\S]*?)```/g)];
  expect(blocks).toHaveLength(1);
  return JSON.parse(blocks[0]![1]!);
}

describe('set format docs', () => {
  it('ships the schema generated from the app: run `npm run set:schema` after changing it', () => {
    expect(readJson(join(DOCS, 'set.schema.json'))).toEqual(setJsonSchema());
  });

  it('shows the example manifest in the README exactly as in example/set.json', () => {
    expect(readmeExample()).toEqual(readJson(join(DOCS, 'example', 'set.json')));
  });

  it('example validates with the JSON Schema', () => {
    const validate = validator();
    expect(validate(readmeExample())).toBe(true);
    expect(validate.errors ?? []).toEqual([]);
  });

  it('example packs cleanly with set:pack', () => {
    const folder = join(DOCS, 'example');
    const result = packSet((path) => {
      const file = join(folder, ...path.split('/'));
      return existsSync(file) ? new Uint8Array(readFileSync(file)) : null;
    });
    expect(result).toMatchObject({ ok: true });
  });

  it('the demo set validates with the JSON Schema too', () => {
    expect(validator()(readJson(join(ROOT, 'sets', 'demo', 'set.json')))).toBe(true);
  });

  it('the JSON Schema rejects what the app rejects field by field', () => {
    const validate = validator();
    expect(validate(manifest())).toBe(true);
    expect(validate({ ...manifest(), colour: 'red' })).toBe(false);
    expect(validate(manifest({ id: 'Bad Id' }))).toBe(false);
    expect(validate(manifest({ name: 'two\nlines' }))).toBe(false);
    const chars = manifest().characters.map((c) => ({ ...c, baseDefense: 21 }));
    expect(validate(manifest({ characters: chars }))).toBe(false);
  });
});
