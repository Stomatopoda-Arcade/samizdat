/**
 * @jest-environment node
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

import { JSDOM } from 'jsdom';

import { PALETTE } from '@/print/style';

const root = join(__dirname, '..', '..');
const site = join(root, 'site');
const read = (...path: string[]) => readFileSync(join(root, ...path), 'utf8');

const html = read('site', 'index.html');
const css = read('site', 'style.css');
const script = read('site', 'script.js');
const page = new JSDOM(html).window.document;

const SCENES = ['title', 'deck', 'summon', 'power', 'recruit', 'fight', 'win', 'play'];
const DIAGRAMS = ['deck', 'summon', 'power', 'recruit', 'fight', 'win'];
const REPO = 'https://github.com/Stomatopoda-Arcade/samizdat';

const words = (text: string | null | undefined) => (text ?? '').split(/\s+/).filter(Boolean);
const textOf = (element: Element) => words(element.textContent).join(' ');

/** Lays the page out as a stack of scenes and runs the real script on it. */
function open({ reducedMotion = false, scrollY = 0, content = 500 } = {}) {
  const SCREEN = 800;
  const SCENE = 2800;
  const dom = new JSDOM(html.replace(/<script.*?<\/script>/, ''), {
    runScripts: 'outside-only',
    pretendToBeVisual: true,
  });
  const { window } = dom;
  const { document } = window;
  const layout = { scrollY, content };
  const motion = { matches: reducedMotion, change: () => {} };
  Object.assign(window, {
    matchMedia: () => ({
      get matches() {
        return motion.matches;
      },
      addEventListener: (_: string, listener: () => void) => (motion.change = listener),
    }),
    requestAnimationFrame: (callback: () => void) => callback(),
  });
  const proto = window.HTMLElement.prototype;
  Object.defineProperty(proto, 'clientHeight', { get: () => SCREEN });
  Object.defineProperty(proto, 'scrollHeight', { get: () => layout.content });
  proto.getBoundingClientRect = function (this: Element) {
    const top = DIAGRAMS.indexOf(this.id) * SCENE - layout.scrollY;
    return { top, height: SCENE } as DOMRect;
  };
  window.eval(script);
  document.dispatchEvent(new window.Event('DOMContentLoaded'));

  const scene = (id: string) => document.getElementById(id)!;
  return {
    document,
    scene,
    /** Scrolls to a fraction of the way through a scene. */
    scrollTo(id: string, progress: number) {
      layout.scrollY = DIAGRAMS.indexOf(id) * SCENE + progress * (SCENE - SCREEN);
      window.dispatchEvent(new window.Event('scroll'));
    },
    resize(height: number) {
      layout.content = height;
      window.dispatchEvent(new window.Event('resize'));
    },
    setReducedMotion(matches: boolean) {
      motion.matches = matches;
      motion.change();
    },
    step: (id: string) => Number(scene(id).dataset.step),
    shown: (id: string, selector: string) =>
      [...scene(id).querySelectorAll(`${selector}.on`)].map(textOf),
  };
}

/** What a scene shows at each of its four steps. */
function atEachStep<T>(id: string, look: (view: ReturnType<typeof open>) => T): T[] {
  const view = open();
  return [0.1, 0.3, 0.6, 0.9].map((progress) => {
    view.scrollTo(id, progress);
    return look(view);
  });
}

describe('page', () => {
  it('has the scenes in order, each with a heading', () => {
    expect([...page.querySelectorAll('main > section')].map((s) => s.id)).toEqual(SCENES);
    expect(page.querySelectorAll('h1')).toHaveLength(1);
    expect(page.querySelector('#title h1 svg')!.getAttribute('aria-label')).toBe('samizdat');
    for (const id of SCENES.slice(1)) {
      expect(page.querySelectorAll(`#${id} h2`)).toHaveLength(1);
    }
  });

  it('numbers every scene after the title', () => {
    const numbers = [...page.querySelectorAll('h2 .key')].map(textOf);
    expect(numbers).toEqual(['1', '2', '3', '4', '5', '6', '7']);
  });

  it('describes every diagram once', () => {
    for (const id of DIAGRAMS) {
      const diagrams = page.querySelectorAll(`#${id} svg`);
      expect(diagrams).toHaveLength(1);
      expect(diagrams[0]!.getAttribute('role')).toBe('img');
      expect(words(diagrams[0]!.getAttribute('aria-label')).length).toBeGreaterThan(10);
    }
  });

  it('stays short', () => {
    const copy = page.querySelector('main')!.cloneNode(true) as Element;
    copy.querySelectorAll('svg').forEach((svg) => svg.remove());
    expect(words(copy.textContent).length).toBeLessThanOrEqual(250);
    for (const paragraph of copy.querySelectorAll('h2 + p')) {
      const sentences = textOf(paragraph).match(/[.!?](?= |$)/g)!;
      expect(sentences.length).toBeLessThanOrEqual(2);
    }
  });

  it('links to the rules first, then the app, a set, making a set and the source', () => {
    const links = [...page.querySelectorAll('a')];
    expect(links.map((a) => a.getAttribute('href'))).toEqual([
      `${REPO}/blob/main/docs/rules.md`,
      `${REPO}/releases`,
      `${REPO}-set-house-rules/releases`,
      `${REPO}/blob/main/docs/set-format/README.md`,
      REPO,
    ]);
    expect(links.map((a) => a.className)).toEqual(['button', '', '', '', '']);
    for (const link of links) {
      const file = link.getAttribute('href')!.split('/blob/main/')[1];
      if (file) expect(existsSync(join(root, file))).toBe(true);
    }
  });
});

describe('branding', () => {
  const shapes = (parent: ParentNode) =>
    [...parent.querySelectorAll('rect, circle, path, g[transform]')].map((shape) =>
      [shape.tagName, ...[...shape.attributes].map((a) => `${a.name}=${a.value}`)].join(' '),
    );
  const svg = (source: string) =>
    new JSDOM(source, { contentType: 'image/svg+xml' }).window.document;

  it('draws the logo and wordmark exactly as the originals', () => {
    const [background, ...logo] = shapes(svg(read('assets', 'logo', 'icon.svg')));
    expect(background).toContain('width=200');
    expect(shapes(page.querySelector('.logo')!)).toEqual(logo);
    // The backs of the cards show the key without its stem.
    expect(shapes(page.querySelector('#logo')!)).toEqual(logo.slice(1));
    expect(read('site', 'favicon.svg')).toBe(read('assets', 'logo', 'icon.svg'));

    const cover = svg(read('assets', 'itch', 'cover.svg'));
    const outlines = (parent: ParentNode, selector: string) =>
      [...parent.querySelectorAll(selector)].map((path) => path.getAttribute('d'));
    const wordmark = outlines(cover, 'svg > g:last-of-type > path');
    expect(wordmark).toHaveLength(8);
    expect(outlines(page, '.wordmark path')).toEqual(wordmark);
  });

  it('uses only the palette', () => {
    const allowed = new Set(Object.values(PALETTE).map((colour) => colour.toLowerCase()));
    const used = `${css}\n${html.replace(/href="#\w+"/g, '')}`.match(
      /#[0-9a-f]{3,8}\b(?=["';\s])/gi,
    )!;
    expect(used.length).toBeGreaterThan(5);
    expect(used.filter((colour) => !allowed.has(colour.toLowerCase()))).toEqual([]);
    expect(css).not.toMatch(/rgba?\(|hsla?\(|oklch\(|color-mix\(/);
  });
});

describe('files', () => {
  const sources = [
    ...[...page.querySelectorAll('[src], link[href]')].map(
      (e) => e.getAttribute('src') ?? e.getAttribute('href')!,
    ),
    ...[...css.matchAll(/url\(\s*['"]?([^'")]+)/g)].map((match) => match[1]!),
  ];

  it('loads only its own files', () => {
    expect(sources).toHaveLength(5);
    for (const source of sources) {
      expect(source).not.toMatch(/^([a-z]+:|\/)/i);
      expect(existsSync(join(site, source))).toBe(true);
    }
    expect(css).not.toContain('@import');
  });

  it('has no networking, storage or tracking', () => {
    expect(script).not.toMatch(
      /fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|import\(|https?:|cookie|localStorage|sessionStorage|indexedDB/,
    );
    expect(page.querySelectorAll('script')).toHaveLength(1);
  });

  it('totals less than 1 MB', () => {
    const files = readdirSync(site, { recursive: true, encoding: 'utf8' });
    const sizes = files.map((file) => statSync(join(site, file))).filter((s) => s.isFile());
    expect(sizes.reduce((sum, s) => sum + s.size, 0)).toBeLessThan(1_000_000);
  });
});

describe('scrolling', () => {
  it('steps through a scene and back again', () => {
    const view = open();
    const steps = [0, 0.3, 0.6, 1, 0.6, 0.3, 0].map((progress) => {
      view.scrollTo('summon', progress);
      return view.step('summon');
    });
    expect(steps).toEqual([1, 2, 3, 4, 3, 2, 1]);
  });

  it('is right on load, before any scrolling', () => {
    // 60 % of the way through the summon scene.
    const view = open({ scrollY: 2800 + 0.6 * 2000 });
    expect(DIAGRAMS.map(view.step)).toEqual([4, 3, 1, 1, 1, 1]);
  });

  it('shows the last step to visitors who want less motion', () => {
    const view = open({ reducedMotion: true });
    expect(view.document.documentElement.classList.contains('animated')).toBe(false);
    expect(DIAGRAMS.map(view.step)).toEqual([4, 4, 4, 4, 4, 4]);

    view.setReducedMotion(false);
    expect(view.document.documentElement.classList.contains('animated')).toBe(true);
    expect(DIAGRAMS.map(view.step)).toEqual([1, 1, 1, 1, 1, 1]);
  });

  it('stops animating a scene that is taller than the screen', () => {
    const view = open({ content: 801 });
    expect(view.scene('deck').classList.contains('static')).toBe(true);
    expect(view.step('deck')).toBe(4);

    view.resize(800);
    expect(view.scene('deck').classList.contains('static')).toBe(false);
    expect(view.step('deck')).toBe(1);
  });

  it('is written at its last step, for when the script does not run', () => {
    const written = [...page.querySelectorAll('[data-show]')].map((e) => e.outerHTML);
    const final = open({ reducedMotion: true });
    // The script skips scenes already on the right step, so step away from it and back.
    final.setReducedMotion(false);
    final.setReducedMotion(true);
    const computed = [...final.document.querySelectorAll('[data-show]')].map((e) => e.outerHTML);
    expect(written.length).toBeGreaterThan(30);
    expect(written).toEqual(computed);
    for (const id of DIAGRAMS) {
      expect((page.getElementById(id) as HTMLElement).dataset).toMatchObject({
        steps: '4',
        step: '4',
      });
    }
  });
});

describe('scenes', () => {
  interface DemoCard {
    name: string;
    suit: string;
    abilities?: Record<string, { name: string }>;
    effect?: { text: string };
  }
  const demo = JSON.parse(read('sets', 'demo', 'set.json')) as {
    characters: DemoCard[];
    aces: DemoCard[];
  };
  const symbol: Record<string, string> = { spades: '♠', hearts: '♥', diamonds: '♦', clubs: '♣' };
  const character = (name: string) => demo.characters.find((c) => c.name === name)!;

  it('shows a legal deck of real demo cards', () => {
    const cards = open({ reducedMotion: true }).shown('deck', '.turn');
    const [leader, ...rest] = cards;
    expect(leader).toMatch(/^Joker /);
    const leaderName = leader!.slice('Joker '.length);
    expect(character(leaderName)).toBeDefined();

    const suits = ['spades', 'hearts', 'diamonds', 'clubs'];
    const characters = rest.slice(0, 4);
    const aces = rest.slice(4);
    suits.forEach((suit, i) => {
      const options = (from: DemoCard[], index: string) =>
        from.filter((c) => c.suit === suit).map((c) => `${index} ${symbol[suit]} ${c.name}`);
      expect(options(demo.characters, 'JQK')).toContain(characters[i]);
      expect(options(demo.aces, 'A')).toContain(aces[i]);
    });
    expect(aces).toHaveLength(4);
    expect(characters.join()).not.toContain(leaderName);
  });

  it('turns the deck over a row at a time', () => {
    expect(atEachStep('deck', (v) => v.shown('deck', '.turn').length)).toEqual([9, 9, 9, 9]);
    const named = (v: ReturnType<typeof open>) =>
      v.scene('deck').querySelectorAll('.turn.on .named').length;
    expect(atEachStep('deck', named)).toEqual([0, 1, 5, 9]);
  });

  it('adds a tier with each face card', () => {
    const tiers = Object.values(character('Night Courier').abilities!).map((a) => a.name);
    const steps = atEachStep('summon', (v) => ({
      cards: v.shown('summon', '[data-show]').filter((t) => /^[JQK]♠/.test(t)).length,
      tiers: [...v.scene('summon').querySelectorAll('.on > .start')].map(textOf),
    }));
    expect(steps).toEqual([0, 1, 2, 3].map((n) => ({ cards: n, tiers: tiers.slice(0, n) })));
  });

  it('adds Attack for an even card, Defense for an odd one and both for a spent Ace', () => {
    const stats = atEachStep('power', (v) => [
      v.shown('power', '.attack'),
      v.shown('power', '.defense'),
    ]);
    expect(stats).toEqual([
      [['0'], ['1']],
      [['1'], ['1']],
      [['1'], ['2']],
      [['2'], ['3']],
    ]);
    const ace = demo.aces.find((a) => a.name === 'Midnight Edition')!;
    expect(open({ reducedMotion: true }).shown('power', '.deal').at(-1)).toBe(
      `A ♠ ${ace.effect!.text} then +1/+1`,
    );
  });

  it('trades three of a kind for a face card of one of their suits', () => {
    const steps = atEachStep('recruit', (v) => [
      v.shown('recruit', '.trade').join(' '),
      v.shown('recruit', '.pick').join(),
    ]);
    expect(steps).toEqual([
      ['', ''],
      ['8 ♠ 8 ♥ 8 ♣', ''],
      ['8 ♠ 8 ♥ 8 ♣', 'Q ♥'],
      ['', 'Q ♥'],
    ]);
  });

  it('only hurts the Leader when nobody blocks', () => {
    const hp = atEachStep('fight', (v) => v.shown('fight', '.leader-hp').join());
    expect(hp).toEqual(['20', '17', '17', '17']);
    const labels = atEachStep('fight', (v) => v.shown('fight', '[data-show]').join(' '));
    expect(labels.map((l) => /Blocked|Defeated/.exec(l)?.[0])).toEqual([
      undefined,
      undefined,
      'Blocked',
      'Defeated',
    ]);
    expect(labels[3]).toContain('Street Crier ♣');
    expect(character('Street Crier').suit).toBe('clubs');
  });

  it('ends with the Leader on 0', () => {
    const hp = atEachStep('win', (v) => v.shown('win', '.leader-hp').join());
    expect(hp).toEqual(['20', '13', '6', '0']);
    const banner = atEachStep('win', (v) => v.shown('win', '.deal').join());
    expect(banner).toEqual(['', '', '', 'You win!']);
  });
});
