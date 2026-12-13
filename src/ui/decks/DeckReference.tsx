import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, useColorScheme, View } from 'react-native';

import { ACE_SLOT, CHARACTER_SLOT, type SlotId } from '@/decks/slots';
import type { SlotResult } from '@/decks/validate';
import { SUITS, type Ability, type Card, type Suit } from '@/sets/schema';

import { SUIT_LABEL, SUIT_SYMBOL, suitColor } from '../card/suits';
import { useColors } from '../kit';
import { Spacing } from '../theme';
import { slotProblem } from './labels';

export type ReferenceSlots = Record<SlotId, SlotResult<{ card: Card }>>;

export interface DeckReferenceProps {
  /** Every slot, resolved. Takes no database, so the duel screen can show an opponent's deck. */
  slots: ReferenceSlots;
  /** Called with a filled slot's card reference when the user taps its card. */
  onPressCard?: (ref: string, slot: SlotId) => void;
  /**
   * What to say about a card that isn't installed, such as the set and version an opponent's
   * card needs. Defaults to saying the reference isn't installed.
   */
  missingText?: (ref: string) => string;
}

/**
 * The at-the-table view of a deck: the Leader with only its leader ability, then a column per
 * suit with the Character's base stats and tier abilities and the suit's Ace. Text is never
 * truncated and follows the device's text size.
 */
export function DeckReference({ slots, onPressCard, missingText }: DeckReferenceProps) {
  return (
    <View style={styles.root}>
      <Section title="Leader">
        <SlotCard result={slots.leader} onPressCard={onPressCard} missingText={missingText}>
          {(card) =>
            card.kind === 'character' ? (
              <AbilityText label="Leader ability" ability={card.leader} />
            ) : null
          }
        </SlotCard>
      </Section>
      {SUITS.map((suit) => (
        <SuitColumn
          key={suit}
          suit={suit}
          slots={slots}
          onPressCard={onPressCard}
          missingText={missingText}
        />
      ))}
    </View>
  );
}

function SuitColumn({
  suit,
  slots,
  onPressCard,
  missingText,
}: {
  suit: Suit;
  slots: ReferenceSlots;
  onPressCard?: DeckReferenceProps['onPressCard'];
  missingText?: DeckReferenceProps['missingText'];
}) {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  return (
    <Section
      title={`${SUIT_SYMBOL[suit]} ${SUIT_LABEL[suit]}`}
      color={suitColor(suit, scheme)}
      testID={`reference-${suit}`}
    >
      <SlotCard
        result={slots[CHARACTER_SLOT[suit]]}
        onPressCard={onPressCard}
        missingText={missingText}
      >
        {(card) =>
          card.kind === 'character' ? (
            <>
              <StatsLine attack={card.baseAttack} defense={card.baseDefense} />
              <AbilityText label="Tier 1" ability={card.abilities.tier1} />
              <AbilityText label="Tier 2" ability={card.abilities.tier2} />
              <AbilityText label="Tier 3" ability={card.abilities.tier3} />
            </>
          ) : null
        }
      </SlotCard>
      <SlotCard
        result={slots[ACE_SLOT[suit]]}
        onPressCard={onPressCard}
        missingText={missingText}
        kindLabel="Ace"
      >
        {(card) =>
          card.kind === 'ace' ? (
            <>
              <AbilityText label="Effect" ability={card.effect} />
              {card.timing ? <AbilityText label="Timing" ability={{ text: card.timing }} /> : null}
            </>
          ) : null
        }
      </SlotCard>
    </Section>
  );
}

function Section({
  title,
  color,
  testID,
  children,
}: {
  title: string;
  color?: string;
  testID?: string;
  children: ReactNode;
}) {
  const colors = useColors();
  return (
    <View testID={testID} style={styles.section}>
      <Text
        accessibilityRole="header"
        style={[styles.sectionTitle, { color: color ?? colors.text }]}
      >
        {title}
      </Text>
      {children}
    </View>
  );
}

function SlotCard({
  result,
  onPressCard,
  missingText,
  kindLabel,
  children,
}: {
  result: SlotResult<{ card: Card }>;
  onPressCard?: DeckReferenceProps['onPressCard'];
  missingText?: DeckReferenceProps['missingText'];
  kindLabel?: string;
  children: (card: Card) => ReactNode;
}) {
  const colors = useColors();
  const card = result.resolved?.card;
  const problem =
    result.status === 'missing' && result.ref && missingText
      ? missingText(result.ref)
      : slotProblem(result.status, result.ref);
  const label = kindLabel ? `${kindLabel}: ` : '';

  const body = (
    <View style={[styles.card, { backgroundColor: colors.backgroundElement }]}>
      {card ? (
        <Text style={[styles.cardName, { color: colors.text }]}>
          {label}
          {card.name}
        </Text>
      ) : (
        <Text style={[styles.cardName, { color: colors.textSecondary }]}>
          {label}
          {result.status === 'empty' ? 'Empty slot' : 'Missing card'}
        </Text>
      )}
      {problem && result.status !== 'empty' ? (
        <Text style={[styles.problem, { color: colors.danger }]}>⚠ {problem}</Text>
      ) : null}
      {card ? children(card) : null}
    </View>
  );

  const ref = result.ref;
  if (!card || !ref || !onPressCard) return body;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Shows the full card"
      onPress={() => onPressCard(ref, result.slot)}
      style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
    >
      {body}
    </Pressable>
  );
}

function StatsLine({ attack, defense }: { attack: number; defense: number }) {
  const colors = useColors();
  return (
    <Text style={[styles.stats, { color: colors.text }]}>
      {attack} Attack / {defense} Defense
    </Text>
  );
}

function AbilityText({ label, ability }: { label: string; ability: Partial<Ability> }) {
  const colors = useColors();
  return (
    <View style={styles.ability}>
      <Text style={[styles.abilityLabel, { color: colors.textSecondary }]}>
        {label}
        {ability.name ? (
          <Text style={[styles.abilityName, { color: colors.text }]}> — {ability.name}</Text>
        ) : null}
      </Text>
      <Text style={[styles.abilityText, { color: colors.text }]}>{ability.text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: Spacing.four },
  section: { gap: Spacing.two },
  sectionTitle: { fontSize: 24, fontWeight: '800' },
  card: { borderRadius: 14, padding: Spacing.three, gap: Spacing.two },
  cardName: { fontSize: 22, fontWeight: '700' },
  problem: { fontSize: 17 },
  stats: { fontSize: 19, fontWeight: '600' },
  ability: { gap: 2 },
  abilityLabel: { fontSize: 15, fontWeight: '700', textTransform: 'uppercase' },
  abilityName: { fontSize: 17, fontWeight: '600', textTransform: 'none' },
  abilityText: { fontSize: 19, lineHeight: 26 },
});
