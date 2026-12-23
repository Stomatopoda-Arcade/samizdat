import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import type { Card } from '@/sets/schema';

import { CardView } from '../CardView';

const character: Card = {
  kind: 'character',
  id: 'typesetter',
  name: 'Typesetter',
  suit: 'hearts',
  baseAttack: 2,
  baseDefense: 3,
  abilities: {
    tier1: { name: 'Set Type', text: 'Makes text **bold** and <b>bold</b>.' },
    tier2: { name: 'Proof', text: 'Second.' },
    tier3: { name: 'Print Run', text: 'Third.' },
  },
  leader: { name: 'Editor', text: 'Leads.' },
  tags: ['press', 'night'],
  flavor: 'Ink-stained.',
};

const ace: Card = {
  kind: 'ace',
  id: 'raid',
  name: 'Night Raid',
  suit: 'spades',
  effect: { name: 'Scatter', text: 'Exhaust a Character.' },
  timing: 'During combat.',
};

/** The text on the card (not the type line above it), top to bottom, with [art] for the art box. */
function cardTexts(): string[] {
  type Node = ReturnType<typeof screen.getByTestId>;
  const textOf = (node: Node | string): string =>
    typeof node === 'string' ? node : node.children.map(textOf).join('');
  const walk = (node: Node | string): string[] => {
    if (typeof node === 'string') return [node];
    if (node.props.testID === 'card-default-frame') return [];
    if (node.props.testID === 'card-art-box') return ['[art]'];
    if (node.type === 'Text') return [textOf(node)];
    return node.children.flatMap(walk);
  };
  return walk(screen.getByTestId('card-view')).filter((text) => text !== '›');
}

const abilityNames = [
  'Tier 1 — Set Type',
  'Tier 2 — Proof',
  'Tier 3 — Print Run',
  'Leader — Editor',
];
const stats = ['Attack', '2', 'Defense', '3'];

describe('CardView', () => {
  it('renders a Character with no images using the default suit frame', async () => {
    await render(<CardView card={character} />);
    expect(screen.getByTestId('card-default-frame')).toBeOnTheScreen();
    expect(screen.queryByTestId('card-frame')).toBeNull();
    expect(screen.queryByTestId('card-art')).toBeNull();
    expect(screen.getByText('Typesetter')).toBeOnTheScreen();
    expect(screen.getByText(/Character · Hearts/)).toBeOnTheScreen();
  });

  it('shows markup literally', async () => {
    await render(<CardView card={character} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Tier 1, Set Type' }));
    expect(screen.getByText('Makes text **bold** and <b>bold</b>.')).toBeOnTheScreen();
  });

  it('labels base stats, every tier and the leader ability', async () => {
    await render(<CardView card={character} />);
    expect(screen.getByText('Attack')).toBeOnTheScreen();
    expect(screen.getByText('2')).toBeOnTheScreen();
    expect(screen.getByText('Defense')).toBeOnTheScreen();
    expect(screen.getByText('3')).toBeOnTheScreen();
    for (const label of ['Tier 1', 'Tier 2', 'Tier 3', 'Leader']) {
      expect(screen.getByText(new RegExp(`^${label}`))).toBeOnTheScreen();
    }
    expect(screen.getByText(/Print Run/)).toBeOnTheScreen();
    expect(screen.getByText('press · night')).toBeOnTheScreen();
    expect(screen.getByText('Ink-stained.')).toBeOnTheScreen();
  });

  it('renders an Ace with its effect and timing', async () => {
    await render(<CardView card={ace} />);
    expect(screen.getByText(/Ace · Spades/)).toBeOnTheScreen();
    expect(screen.getByText(/^Effect/)).toBeOnTheScreen();
    expect(screen.getByText('Exhaust a Character.')).toBeOnTheScreen();
    expect(screen.getByText(/^Timing/)).toBeOnTheScreen();
    expect(screen.getByText('During combat.')).toBeOnTheScreen();
    expect(screen.queryByText('Attack')).toBeNull();
  });

  it('shows only ability names until one is opened, then only that ability', async () => {
    await render(<CardView card={character} />);
    for (const text of [/Makes text/, 'Second.', 'Third.', 'Leads.']) {
      expect(screen.queryByText(text)).toBeNull();
    }
    for (const name of ['Tier 1, Set Type', 'Tier 3, Print Run', 'Leader, Editor']) {
      expect(screen.getByRole('button', { name })).toBeOnTheScreen();
    }

    await fireEvent.press(screen.getByRole('button', { name: 'Tier 2, Proof' }));
    const modal = within(screen.getByTestId('ability-modal'));
    expect(modal.getByText('Tier 2')).toBeOnTheScreen();
    expect(modal.getByText('Proof')).toBeOnTheScreen();
    expect(modal.getByText('Second.')).toBeOnTheScreen();
    for (const text of [/Makes text/, 'Third.', 'Leads.']) {
      expect(screen.queryByText(text)).toBeNull();
    }

    await fireEvent.press(modal.getByText('Close'));
    expect(screen.queryByTestId('ability-modal')).toBeNull();
    expect(screen.queryByText('Second.')).toBeNull();
  });

  it('orders a Character: name, art, tags, abilities, flavor, stats', async () => {
    await render(<CardView card={character} />);
    expect(cardTexts()).toEqual([
      'Typesetter',
      '[art]',
      'press · night',
      ...abilityNames,
      'Ink-stained.',
      ...stats,
    ]);
  });

  it('leaves out missing tags and flavor', async () => {
    await render(<CardView card={{ ...character, tags: [], flavor: undefined }} />);
    expect(cardTexts()).toEqual(['Typesetter', '[art]', ...abilityNames, ...stats]);
  });

  it('orders an Ace: name, art, tags, effect, timing, flavor', async () => {
    await render(<CardView card={{ ...ace, tags: ['raid-tag'], flavor: 'Lights out.' }} />);
    expect(cardTexts()).toEqual([
      'Night Raid',
      '[art]',
      'raid-tag',
      'Effect — Scatter',
      'Exhaust a Character.',
      'Timing',
      'During combat.',
      'Lights out.',
    ]);
  });

  it.each([
    ['Character', character, '♥ Character · Hearts'],
    ['Ace', ace, '♠ Ace · Spades'],
  ])('shows the type line of a %s above the card, not on it', async (_kind, card, line) => {
    await render(<CardView card={card} frameUri="file:///f.png" />);
    expect(screen.getByText(line)).toBeOnTheScreen();
    expect(within(screen.getByTestId('card-view')).queryByText(line)).toBeNull();
    const [first, second] = screen.getByTestId('card-view').parent!.children;
    expect(first).toBe(screen.getByText(line));
    expect(second).toBe(screen.getByTestId('card-view'));
  });

  it('uses frame and art images when given', async () => {
    await render(<CardView card={character} frameUri="file:///f.png" artUri="file:///a.png" />);
    expect(screen.getByTestId('card-frame')).toBeOnTheScreen();
    expect(screen.getByTestId('card-art')).toBeOnTheScreen();
    expect(screen.queryByTestId('card-default-frame')).toBeNull();
  });

  it('shows art in a full-width 4:3 box, with the suit symbol when there is no art', async () => {
    await render(<CardView card={character} />);
    const box = screen.getByTestId('card-art-box');
    expect(StyleSheet.flatten(box.props.style)).toMatchObject({
      aspectRatio: 4 / 3,
      width: '100%',
    });
    expect(screen.getAllByText('♥').length).toBeGreaterThan(0);
  });
});
