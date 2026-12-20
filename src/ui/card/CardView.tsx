import { Image } from 'expo-image';
import { StyleSheet, Text, useColorScheme, View } from 'react-native';

import type { Ability, Card } from '@/sets/schema';

import { useColors } from '../kit';
import { Spacing } from '../theme';
import { SUIT_LABEL, SUIT_SYMBOL, suitColor } from './suits';

export interface CardViewProps {
  card: Card;
  /** URI of the set's frame image for this card's suit, if it has one. */
  frameUri?: string;
  /** URI of the card's art image, if it has one. */
  artUri?: string;
}

/**
 * A card with its frame, art, name, stats and labeled abilities. Shared by the Library and
 * later the deck and duel reference screens. Every text goes through a plain <Text>, so markup
 * in card text is shown exactly as written.
 */
export function CardView({ card, frameUri, artUri }: CardViewProps) {
  const colors = useColors();
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const accent = suitColor(card.suit, scheme);
  const symbol = SUIT_SYMBOL[card.suit];

  return (
    <View
      testID="card-view"
      accessibilityLabel={`${card.name}, ${card.kind === 'ace' ? 'Ace' : 'Character'} of ${SUIT_LABEL[card.suit]}`}
      style={[
        styles.card,
        { backgroundColor: colors.backgroundElement },
        frameUri ? null : { borderColor: accent, borderWidth: 3 },
      ]}
    >
      {frameUri ? (
        <Image
          testID="card-frame"
          source={{ uri: frameUri }}
          contentFit="fill"
          style={StyleSheet.absoluteFill}
          accessibilityIgnoresInvertColors
        />
      ) : (
        <View testID="card-default-frame" style={styles.corners} pointerEvents="none">
          <Text style={[styles.corner, { color: accent }]}>{symbol}</Text>
          <Text style={[styles.corner, { color: accent }]}>{symbol}</Text>
        </View>
      )}

      <View style={styles.header}>
        <Text style={[styles.name, { color: colors.text }]}>{card.name}</Text>
        <Text style={[styles.kind, { color: accent }]}>
          {symbol} {card.kind === 'ace' ? 'Ace' : 'Character'} · {SUIT_LABEL[card.suit]}
        </Text>
      </View>

      <View testID="card-art-box" style={[styles.art, { borderColor: accent }]}>
        {artUri ? (
          <Image
            testID="card-art"
            source={{ uri: artUri }}
            contentFit="cover"
            style={StyleSheet.absoluteFill}
            accessibilityIgnoresInvertColors
          />
        ) : (
          <Text style={[styles.artSymbol, { color: accent }]}>{symbol}</Text>
        )}
      </View>

      {card.kind === 'character' ? (
        <>
          <View style={styles.stats}>
            <Stat label="Attack" value={card.baseAttack} />
            <Stat label="Defense" value={card.baseDefense} />
          </View>
          <AbilityBlock label="Tier 1" ability={card.abilities.tier1} />
          <AbilityBlock label="Tier 2" ability={card.abilities.tier2} />
          <AbilityBlock label="Tier 3" ability={card.abilities.tier3} />
          <AbilityBlock label="Leader" ability={card.leader} />
        </>
      ) : (
        <>
          <AbilityBlock label="Effect" ability={card.effect} />
          {card.timing ? <AbilityBlock label="Timing" ability={{ text: card.timing }} /> : null}
        </>
      )}

      {card.tags && card.tags.length > 0 ? (
        <Text style={[styles.tags, { color: colors.textSecondary }]}>{card.tags.join(' · ')}</Text>
      ) : null}
      {card.flavor ? (
        <Text style={[styles.flavor, { color: colors.textSecondary }]}>{card.flavor}</Text>
      ) : null}
    </View>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  const colors = useColors();
  return (
    <View style={[styles.stat, { backgroundColor: colors.background }]}>
      <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{label}</Text>
      <Text style={[styles.statValue, { color: colors.text }]}>{value}</Text>
    </View>
  );
}

function AbilityBlock({ label, ability }: { label: string; ability: Partial<Ability> }) {
  const colors = useColors();
  return (
    <View style={[styles.ability, { backgroundColor: colors.background }]}>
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
  card: {
    borderRadius: 16,
    padding: Spacing.three,
    gap: Spacing.two,
    overflow: 'hidden',
  },
  corners: {
    ...StyleSheet.absoluteFill,
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: Spacing.two,
  },
  corner: { fontSize: 18 },
  header: { alignItems: 'center', gap: 2, paddingHorizontal: Spacing.four },
  name: { fontSize: 22, fontWeight: '700', textAlign: 'center' },
  kind: { fontSize: 14, fontWeight: '600' },
  // A landscape box across the card, as trading card games lay out art: a portrait window on a
  // portrait card looked like a playing card on a playing card. The printed cards match it.
  art: {
    aspectRatio: 4 / 3,
    width: '100%',
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  artSymbol: { fontSize: 72 },
  stats: { flexDirection: 'row', gap: Spacing.two },
  stat: { flex: 1, borderRadius: 10, padding: Spacing.two, alignItems: 'center' },
  statLabel: { fontSize: 12, fontWeight: '600', textTransform: 'uppercase' },
  statValue: { fontSize: 24, fontWeight: '700' },
  ability: { borderRadius: 10, padding: Spacing.two, gap: 2 },
  abilityLabel: { fontSize: 13, fontWeight: '700', textTransform: 'uppercase' },
  abilityName: { fontSize: 15, fontWeight: '600', textTransform: 'none' },
  abilityText: { fontSize: 15, lineHeight: 21 },
  tags: { fontSize: 13 },
  flavor: { fontSize: 14, fontStyle: 'italic' },
});
