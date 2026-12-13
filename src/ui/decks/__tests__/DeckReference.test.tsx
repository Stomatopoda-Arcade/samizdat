import { fireEvent, render, screen, within } from '@testing-library/react-native';

import { ACE_SLOT, CHARACTER_SLOT, emptySlots, type DeckSlots } from '@/decks/slots';
import { evaluateDeck } from '@/decks/validate';
import { SUITS, type Card, type Suit } from '@/sets/schema';

import { DeckReference } from '../DeckReference';

const ability = (name: string) => ({ name, text: `${name} text.` });

function character(suit: Suit, id = `${suit}-hero`): Card {
  return {
    kind: 'character',
    id,
    name: `${suit} hero ${id}`,
    suit,
    baseAttack: 2,
    baseDefense: 3,
    abilities: {
      tier1: ability(`${id} T1`),
      tier2: ability(`${id} T2`),
      tier3: ability(`${id} T3`),
    },
    leader: ability(`${id} Lead`),
  };
}

function ace(suit: Suit): Card {
  return {
    kind: 'ace',
    id: `${suit}-ace`,
    name: `${suit} ace`,
    suit,
    effect: { name: `${suit} Strike`, text: `${suit} effect text.` },
    timing: `${suit} timing text.`,
  };
}

const LIBRARY = new Map<string, { card: Card }>();
for (const suit of SUITS) {
  LIBRARY.set(`s/${suit}-hero`, { card: character(suit) });
  LIBRARY.set(`s/${suit}-ace`, { card: ace(suit) });
}
LIBRARY.set('s/boss', { card: character('diamonds', 'boss') });

function deck(): DeckSlots {
  const slots = emptySlots();
  slots.leader = 's/boss';
  for (const suit of SUITS) {
    slots[CHARACTER_SLOT[suit]] = `s/${suit}-hero`;
    slots[ACE_SLOT[suit]] = `s/${suit}-ace`;
  }
  return slots;
}

const evaluate = (slots: DeckSlots) => evaluateDeck(slots, (ref) => LIBRARY.get(ref) ?? null).slots;

describe('DeckReference', () => {
  it('shows the Leader ability and every suit column with stats, tiers and Ace', async () => {
    await render(<DeckReference slots={evaluate(deck())} />);

    expect(screen.getByText('diamonds hero boss')).toBeOnTheScreen();
    expect(screen.getByText(/^Leader ability/)).toBeOnTheScreen();
    expect(screen.getByText('boss Lead text.')).toBeOnTheScreen();

    for (const suit of SUITS) {
      const column = within(screen.getByTestId(`reference-${suit}`));
      expect(column.getByText(`${suit} hero ${suit}-hero`)).toBeOnTheScreen();
      expect(column.getByText('2 Attack / 3 Defense')).toBeOnTheScreen();
      for (const tier of ['T1', 'T2', 'T3']) {
        expect(column.getByText(`${suit}-hero ${tier} text.`)).toBeOnTheScreen();
      }
      expect(column.getByText(`Ace: ${suit} ace`)).toBeOnTheScreen();
      expect(column.getByText(`${suit} effect text.`)).toBeOnTheScreen();
      expect(column.getByText(`${suit} timing text.`)).toBeOnTheScreen();
      // Suit Characters show tiers, not their leader ability.
      expect(column.queryByText(`${suit}-hero Lead text.`)).toBeNull();
    }
  });

  it('presents only the leader ability for the Leader, not its tiers', async () => {
    await render(<DeckReference slots={evaluate(deck())} />);
    expect(screen.queryByText('boss T1 text.')).toBeNull();
    expect(screen.queryByText('boss T2 text.')).toBeNull();
    expect(screen.queryByText('boss T3 text.')).toBeNull();
  });

  it('shows the order Spades, Hearts, Diamonds, Clubs', async () => {
    await render(<DeckReference slots={evaluate(deck())} />);
    const headers = screen.getAllByRole('header').map((h) => h.props.children);
    expect(headers).toEqual(['Leader', '♠ Spades', '♥ Hearts', '♦ Diamonds', '♣ Clubs']);
  });

  it('shows a missing Ace in place with its card reference', async () => {
    const slots = { ...deck(), aceClubs: 'gone.set/clubs-ace' };
    await render(<DeckReference slots={evaluate(slots)} />);

    const clubs = within(screen.getByTestId('reference-clubs'));
    expect(clubs.getByText(/Missing card/)).toBeOnTheScreen();
    expect(clubs.getByText(/gone\.set\/clubs-ace is not installed/)).toBeOnTheScreen();
    expect(clubs.getByText('clubs hero clubs-hero')).toBeOnTheScreen();
    expect(
      within(screen.getByTestId('reference-spades')).getByText('Ace: spades ace'),
    ).toBeOnTheScreen();
  });

  it('shows empty slots in place', async () => {
    await render(<DeckReference slots={evaluate(emptySlots())} />);
    expect(screen.getAllByText(/Empty slot/)).toHaveLength(9);
  });

  it('reports taps on cards with their reference', async () => {
    const onPressCard = jest.fn();
    await render(<DeckReference slots={evaluate(deck())} onPressCard={onPressCard} />);
    await fireEvent.press(screen.getByText('Ace: diamonds ace'));
    expect(onPressCard).toHaveBeenCalledWith('s/diamonds-ace', 'aceDiamonds');
  });

  it('never limits the number of lines', async () => {
    await render(<DeckReference slots={evaluate(deck())} />);
    const texts = screen.root?.queryAll((node) => node.type === 'Text') ?? [];
    expect(texts.length).toBeGreaterThan(0);
    expect(texts.filter((node) => node.props.numberOfLines)).toEqual([]);
  });
});
