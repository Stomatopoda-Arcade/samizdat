import { render, screen } from '@testing-library/react-native';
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
    await render(
      <CardView
        card={{
          kind: 'ace',
          id: 'raid',
          name: 'Night Raid',
          suit: 'spades',
          effect: { name: 'Scatter', text: 'Exhaust a Character.' },
          timing: 'During combat.',
        }}
      />,
    );
    expect(screen.getByText(/Ace · Spades/)).toBeOnTheScreen();
    expect(screen.getByText(/^Effect/)).toBeOnTheScreen();
    expect(screen.getByText('Exhaust a Character.')).toBeOnTheScreen();
    expect(screen.getByText(/^Timing/)).toBeOnTheScreen();
    expect(screen.getByText('During combat.')).toBeOnTheScreen();
    expect(screen.queryByText('Attack')).toBeNull();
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
