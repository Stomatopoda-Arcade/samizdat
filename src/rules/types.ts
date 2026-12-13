/**
 * The bundled rules, as produced by `npm run rules:build` from `docs/rules.md`. Tokens are a
 * pruned form of marked's lexer output, so the app needs no Markdown parser at runtime.
 */
export interface RulesDocument {
  /** The `version` from the front matter of `docs/rules.md`. */
  version: string;
  /** The document's `#` title. */
  title: string;
  /** One entry per `##` heading, in order. These make the table of contents. */
  sections: RulesSection[];
}

export interface RulesSection {
  slug: string;
  title: string;
  /** The section's content, without its own heading. */
  tokens: RulesToken[];
}

/**
 * A lexer token. `type` decides how it is drawn; the renderer supports headings, paragraphs,
 * lists, text, emphasis, strong and code spans, and draws anything else as its `raw` text.
 */
export interface RulesToken {
  type: string;
  raw?: string;
  text?: string;
  depth?: number;
  ordered?: boolean;
  start?: number | '';
  items?: RulesToken[];
  tokens?: RulesToken[];
}

export const QUICK_REFERENCE_SLUG = 'quick-reference';
