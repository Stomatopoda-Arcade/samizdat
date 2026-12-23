/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { buildRules, slugify } from '../build';
import { QUICK_REFERENCE_SLUG } from '../types';

const ROOT = join(__dirname, '..', '..', '..');
const SOURCE = readFileSync(join(ROOT, 'docs', 'rules.md'), 'utf8');
const BUNDLED = JSON.parse(readFileSync(join(ROOT, 'assets', 'rules', 'rules.json'), 'utf8'));

const content = (tokens: { type: string }[]) => tokens.filter((t) => t.type !== 'space');
const doc = (body: string, front = 'version: 2.1.0') => `---\n${front}\n---\n\n${body}`;

describe('rules build', () => {
  it('bundles the current docs/rules.md: run `npm run rules:build` after editing it', () => {
    expect(BUNDLED).toEqual(buildRules(SOURCE));
  });

  it('lists every ## section of docs/rules.md, in order', () => {
    const headings = [...SOURCE.matchAll(/^## (.+)$/gm)].map((m) => m[1]);
    expect(headings.length).toBeGreaterThan(5);
    expect(BUNDLED.sections.map((s: { title: string }) => s.title)).toEqual(headings);
    expect(BUNDLED.sections.map((s: { slug: string }) => s.slug)).toContain('combat-rules');
    expect(BUNDLED.sections.at(-1).slug).toBe(QUICK_REFERENCE_SLUG);
  });

  it('lists dice for HP and Character stats', () => {
    const supplies = SOURCE.split(/^## /m).find((part) => part.startsWith('What You Need'))!;
    expect(supplies).toMatch(/twenty-sided dice \(D20\), 1 per player/);
    expect(supplies).toMatch(/8 six-sided dice \(D6\) per player, 2 for each of your Characters/);
  });

  it('reads the version and title', () => {
    const rules = buildRules(doc('# Title\n\n## One\n\nText.\n\n## Quick Reference\n\nShort.'));
    expect(rules.version).toBe('2.1.0');
    expect(rules.title).toBe('Title');
    expect(rules.sections.map((s) => s.slug)).toEqual(['one', 'quick-reference']);
    expect(content(rules.sections[0]!.tokens)[0]).toMatchObject({
      type: 'paragraph',
      text: 'Text.',
    });
  });

  it('strips zero-width characters', () => {
    const rules = buildRules(doc('# T​\n\n## ​One\n\n​Text.\n\n## Quick Reference'));
    expect(rules.title).toBe('T');
    expect(rules.sections[0]!.title).toBe('One');
    expect(JSON.stringify(rules)).not.toMatch(/​/);
  });

  it('keeps raw text only for tokens the app does not render', () => {
    const rules = buildRules(doc('# T\n\n## One\n\n> quoted\n\n**bold**\n\n## Quick Reference'));
    const [quote, paragraph] = content(rules.sections[0]!.tokens);
    expect(quote).toMatchObject({ type: 'blockquote', raw: '> quoted' });
    expect(paragraph).not.toHaveProperty('raw');
  });

  it.each([
    ['no front matter', '# T\n\n## Quick Reference'],
    ['no version', doc('# T\n\n## Quick Reference', 'other: 1')],
    ['no title', doc('## Quick Reference')],
    ['two titles', doc('# A\n\n# B\n\n## Quick Reference')],
    ['text before a section', doc('# T\n\nLoose.\n\n## Quick Reference')],
    ['duplicate sections', doc('# T\n\n## A\n\n## A\n\n## Quick Reference')],
    ['no quick reference', doc('# T\n\n## A')],
  ])('refuses %s', (_, markdown) => {
    expect(() => buildRules(markdown)).toThrow();
  });

  it('slugifies titles', () => {
    expect(slugify('Pre-Duel Handshake & Setup')).toBe('pre-duel-handshake-setup');
    expect(slugify('Combat Rules')).toBe('combat-rules');
  });
});

describe('rules text', () => {
  const text = SOURCE.replace(/\*/g, '');

  it('mentions the app rarely, and always with the paper alternative', () => {
    const mentions = text.split('\n').filter((line) => /\b(app|phones?|QR|tab)\b/i.test(line));
    expect(mentions.length).toBeGreaterThan(0);
    expect(mentions.length).toBeLessThanOrEqual(2);
    for (const line of mentions) expect(line).toMatch(/\b(printed|paper)\b/);
  });

  it.each([
    ['default stats', /no stats has 0 Attack and 1 Defense/],
    ['zero Defense', /total Defense is 0 is defeated immediately/],
    ['defeat threshold', /damage greater than or equal to its total Defense this turn/],
    ['zero Defense is final', /No ability can prevent this defeat/],
    ['damage until end of turn', /Damage stays on a Character until end of turn/],
    ['one attacker per blocker', /Each blocker blocks one attacker unless a card says otherwise/],
    ['divided damage', /An attacker with several blockers divides its damage among them/],
    [
      'blocked stays blocked',
      /stays blocked for the rest of combat, even if all its blockers leave/,
    ],
    ['until your next turn', /Until your next turn: through your opponent's next turn/],
    [
      'Ace played when its timing says',
      /Played from hand as a single-use event, when its timing says/,
    ],
    ['spent Ace is Energy', /face-up spent Ace counts as an Energy card of its suit/],
    [
      'window before blocks',
      /When an opposing Character attacks: after your opponent declares attackers, before blockers/,
    ],
    [
      'window before damage',
      /After blockers are declared: after blockers are declared, before damage/,
    ],
    ['defending player only', /Only the defending player interrupts/],
    ['no responses', /your opponent can't respond to your interrupt/],
    ['Ace timing decides', /no timing, is played only in your own Main phases/],
    ['one interrupt Ace', /at most one interrupt Ace during each of your opponent's turns/],
    [
      'interrupt is not an Energy play',
      /doesn't use your Energy action or your Character action.*It doesn't count as playing an Energy card/,
    ],
    ['face down, no stats', /A face-down Ace gives no stats and isn't an Energy card/],
    [
      'flip with the Energy action',
      /use your Energy action, or an extra Energy play granted by an ability, to flip one face-down Ace/,
    ],
    ['flip is an Energy play', /Flipping counts as playing an Energy card of its suit/],
    ['blocker cannot pay', /A blocking Character can't be exhausted to pay for an ability/],
    ['HP cap', /can't go above 20 HP/],
    ['Leader is not a Character', /Leader is not one of your Characters/],
    ['start of turn', /first resolve any effects that happen "at the start of your turn"/],
    ['zero damage', /0 Attack deals no damage/],
    ['stat cap', /total Attack and total Defense can't go above 6/],
    [
      'continuous stat cap',
      /lesser of 6 and the sum of .* worked out again whenever any of these change/,
    ],
    ['extra damage is not Attack', /Extra damage isn't Attack: .*the stat cap doesn't limit it/],
    ['extra damage example', /6 total Attack and 3 extra damage deals 9 damage/],
    ['no extra damage without damage', /deals no damage, .* deals no extra damage/],
    ['dividing extra damage', /divides its damage adds its extra damage once/],
    ['zero Attack die', /0 Attack, leave its Attack die off .* Defense die alone/],
    ['even Energy', /Even number cards \(2, 4, 6, 8, 10\): \+1 Attack/],
    ['odd Energy', /Odd number cards \(3, 5, 7, 9\): \+1 Defense/],
    ['spent Ace', /\+1 Attack and \+1 Defense for the rest of the duel/],
    ['Ace uses the Energy action', /Playing an Ace uses this action/],
    ['first player roll', /rolls their D20.*re-roll.*high roller chooses to go first or second/],
    ['opening hand of 7', /Both players draw 7 cards/],
    [
      'face-card mulligan',
      /no face cards.*reveal it, shuffle it into your deck and draw a new 7.*once/,
    ],
    ['first draw skipped', /player going first skips the Draw phase of their first turn/],
    ['deck composition', /1 Leader:.*\n.*1 Character per suit.*\n.*1 Ace per suit/],
    ['singleton', /no Character may appear in a deck more than once, and that includes the Leader/],
    ['Leader ability only', /Leader contributes only its leader ability/],
    ['compare decks', /Players show each other their decks/],
    [
      'free play single set',
      /each deck uses cards from a (\*\*)?single set(\*\*)?, from any universe\. You and your opponent may use different sets/,
    ],
  ])('states the %s rule', (_, pattern) => {
    expect(text).toMatch(pattern);
  });
});
