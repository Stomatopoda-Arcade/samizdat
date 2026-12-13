import bundled from '../../assets/rules/rules.json';
import { QUICK_REFERENCE_SLUG, type RulesDocument, type RulesSection } from './types';

export { QUICK_REFERENCE_SLUG } from './types';
export type { RulesDocument, RulesSection, RulesToken } from './types';

/** The rules bundled with this build, generated from docs/rules.md by `npm run rules:build`. */
export const RULES = bundled as RulesDocument;

export function getRulesSection(slug: string): RulesSection | null {
  return RULES.sections.find((s) => s.slug === slug) ?? null;
}

/** The sections listed in the table of contents. The quick reference has its own entry. */
export function contentsSections(): RulesSection[] {
  return RULES.sections.filter((s) => s.slug !== QUICK_REFERENCE_SLUG);
}
