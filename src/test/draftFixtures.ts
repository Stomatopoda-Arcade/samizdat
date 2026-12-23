import { addCard, newContent, type DraftContent } from '@/builder/draft';
import { SUITS } from '@/sets/schema';

const ability = (name: string) => ({ name, text: `${name} does something.` });

/** Draft content that is ready to release: one Character and one Ace per suit, all filled in. */
export function readyContent(name = 'Harbour Nights'): DraftContent {
  let content = newContent(name, { id: 'harbour-test', name: 'Harbour', description: '' }, 'Ada');
  for (const suit of SUITS) {
    content = addCard(content, 'character', suit).content;
    content = addCard(content, 'ace', suit).content;
  }
  return {
    ...content,
    characters: content.characters.map((c) => ({
      ...c,
      name: `${c.suit} Sailor`,
      abilities: { tier1: ability('One'), tier2: ability('Two'), tier3: ability('Three') },
      leader: ability('Lead'),
    })),
    aces: content.aces.map((a) => ({
      ...a,
      name: `${a.suit} Storm`,
      effect: { name: '', text: 'Draw a card.' },
    })),
  };
}
