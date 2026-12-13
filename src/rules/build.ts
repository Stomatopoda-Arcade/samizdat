// Build time only (`npm run rules:build` and tests): marked is a dev dependency, so the app must
// never import this module. The app reads the generated JSON instead.
import { lexer, type Token } from 'marked';

import {
  QUICK_REFERENCE_SLUG,
  type RulesDocument,
  type RulesSection,
  type RulesToken,
} from './types';

const FRONT_MATTER = /^---\n([\s\S]*?)\n---\n/;
// Zero-width spaces, joiners and byte-order marks, which pasted text tends to carry.
const ZERO_WIDTH = /[​-‍⁠﻿]/g;

export function slugify(title: string): string {
  return title
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function parseFrontMatter(markdown: string): { version: string; body: string } {
  const match = FRONT_MATTER.exec(markdown);
  if (!match) throw new Error('docs/rules.md must start with front matter (---).');
  const fields = new Map(
    match[1]!.split('\n').map((line) => {
      const colon = line.indexOf(':');
      return [line.slice(0, colon).trim(), line.slice(colon + 1).trim()] as const;
    }),
  );
  const version = fields.get('version');
  if (!version) throw new Error('The rules front matter needs a version.');
  return { version, body: markdown.slice(match[0].length) };
}

/** Token types the renderer draws; others fall back to their raw source text. */
export const RENDERED_TYPES: ReadonlySet<string> = new Set([
  'heading',
  'paragraph',
  'list',
  'list_item',
  'text',
  'em',
  'strong',
  'codespan',
  'space',
]);

/** Keeps only the fields the renderer reads, recursively. */
function prune(token: Token): RulesToken {
  const t = token as Token & Partial<Record<keyof RulesToken, unknown>>;
  const out: RulesToken = { type: t.type };
  // Raw source is only needed where the renderer falls back to it.
  if (!RENDERED_TYPES.has(t.type) && typeof t.raw === 'string') out.raw = t.raw;
  if (typeof t.text === 'string') out.text = t.text;
  if (typeof t.depth === 'number') out.depth = t.depth;
  if (typeof t.ordered === 'boolean') out.ordered = t.ordered;
  if (typeof t.start === 'number' || t.start === '') out.start = t.start;
  if (Array.isArray(t.items)) out.items = (t.items as Token[]).map(prune);
  if (Array.isArray(t.tokens)) out.tokens = (t.tokens as Token[]).map(prune);
  return out;
}

/** Parses `docs/rules.md` into the document the Rules tab renders. */
export function buildRules(markdown: string): RulesDocument {
  const { version, body } = parseFrontMatter(
    markdown.replace(/\r\n/g, '\n').replace(ZERO_WIDTH, ''),
  );
  const tokens = lexer(body);

  let title: string | null = null;
  const sections: RulesSection[] = [];
  for (const token of tokens) {
    if (token.type === 'heading' && token.depth === 1) {
      if (title !== null) throw new Error('The rules must have a single # title.');
      title = token.text;
    } else if (token.type === 'heading' && token.depth === 2) {
      sections.push({ slug: slugify(token.text), title: token.text, tokens: [] });
    } else if (sections.length > 0) {
      sections.at(-1)!.tokens.push(prune(token));
    } else if (token.type !== 'space') {
      throw new Error('Rules content must come after the title, under a ## section.');
    }
  }

  if (title === null) throw new Error('The rules need a # title.');
  const slugs = new Set(sections.map((s) => s.slug));
  if (slugs.size !== sections.length) throw new Error('Two rules sections have the same title.');
  if (!slugs.has(QUICK_REFERENCE_SLUG)) throw new Error('The rules need a ## Quick Reference.');
  return { version, title, sections };
}
