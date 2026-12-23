import type { DraftCard } from '@/builder/draft';
import type { Ability, Card } from '@/sets/schema';

const or = (text: string, placeholder: string) => (text.trim() ? text : placeholder);

const ability = ({ name, text }: Ability): Ability => ({
  name: or(name, 'No name yet'),
  text: or(text, 'No text yet.'),
});

/** The card as the Library would show it, with placeholders for what isn't written yet. */
export function previewCard(card: DraftCard): Card {
  const shared = {
    id: card.id,
    suit: card.suit,
    name: or(card.name, 'No name yet'),
    tags: card.tags.length > 0 ? card.tags : undefined,
    flavor: card.flavor.trim() ? card.flavor : undefined,
    image: card.image ?? undefined,
  };
  if (card.kind === 'ace') {
    return {
      kind: 'ace',
      ...shared,
      effect: { name: card.effect.name.trim() || undefined, text: ability(card.effect).text },
      timing: card.timing.trim() ? card.timing : undefined,
    };
  }
  return {
    kind: 'character',
    ...shared,
    baseAttack: card.baseAttack,
    baseDefense: card.baseDefense,
    abilities: {
      tier1: ability(card.abilities.tier1),
      tier2: ability(card.abilities.tier2),
      tier3: ability(card.abilities.tier3),
    },
    leader: ability(card.leader),
  };
}
