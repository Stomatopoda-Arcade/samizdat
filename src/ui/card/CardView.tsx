import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, useColorScheme, View } from 'react-native';

import type { Ability, Card } from '@/sets/schema';

import { useColors } from '../kit';
import { Spacing } from '../theme';
import { AbilityModal } from './AbilityModal';
import { SUIT_LABEL, SUIT_SYMBOL, suitColor } from './suits';

export interface CardViewProps {
  card: Card;
  /** URI of the set's frame image for this card's suit, if it has one. */
  frameUri?: string;
  /** URI of the card's art image, if it has one. */
  artUri?: string;
}

/**
 * A card with its frame, art, name, labeled abilities and stats, under a line giving its type and
 * suit. A Character's abilities show only their names; tapping one opens its full text. Shared by
 * the card detail screens and the deck builder's card picker. Every text goes through a plain
 * <Text>, so markup in card text is shown exactly as written.
 */
export function CardView({ card, frameUri, artUri }: CardViewProps) {
  const colors = useColors();
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const accent = suitColor(card.suit, scheme);
  const symbol = SUIT_SYMBOL[card.suit];

  const [opened, setOpened] = useState<{ label: string; ability: Ability } | null>(null);
  const kind = card.kind === 'ace' ? 'Ace' : 'Character';

  return (
    <View style={styles.wrapper}>
      <Text style={[styles.kind, { color: accent }]}>
        {symbol} {kind} · {SUIT_LABEL[card.suit]}
      </Text>

      <View
        testID="card-view"
        accessibilityLabel={`${card.name}, ${kind} of ${SUIT_LABEL[card.suit]}`}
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

        <Text style={[styles.name, { color: colors.text }]}>{card.name}</Text>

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

        {card.tags && card.tags.length > 0 ? (
          <Text style={[styles.tags, { color: colors.textSecondary }]}>
            {card.tags.join(' · ')}
          </Text>
        ) : null}
        {card.kind === 'character' ? (
          <>
            <AbilityRow label="Tier 1" ability={card.abilities.tier1} onOpen={setOpened} />
            <AbilityRow label="Tier 2" ability={card.abilities.tier2} onOpen={setOpened} />
            <AbilityRow label="Tier 3" ability={card.abilities.tier3} onOpen={setOpened} />
            <AbilityRow label="Leader" ability={card.leader} onOpen={setOpened} />
          </>
        ) : (
          <>
            <AbilityBlock label="Effect" ability={card.effect} />
            {card.timing ? <AbilityBlock label="Timing" ability={{ text: card.timing }} /> : null}
          </>
        )}

        {card.flavor ? (
          <Text style={[styles.flavor, { color: colors.textSecondary }]}>{card.flavor}</Text>
        ) : null}
        {card.kind === 'character' ? (
          <View style={styles.stats}>
            <Stat label="Attack" value={card.baseAttack} />
            <Stat label="Defense" value={card.baseDefense} />
          </View>
        ) : null}
      </View>

      {opened ? <AbilityModal {...opened} onClose={() => setOpened(null)} /> : null}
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

/** A Character ability's label and name. Tapping it opens the full ability. */
function AbilityRow({
  label,
  ability,
  onOpen,
}: {
  label: string;
  ability: Ability;
  onOpen: (opened: { label: string; ability: Ability }) => void;
}) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${ability.name}`}
      onPress={() => onOpen({ label, ability })}
      style={({ pressed }) => [
        styles.ability,
        styles.abilityRow,
        { backgroundColor: colors.background, opacity: pressed ? 0.7 : 1 },
      ]}
    >
      <Text style={[styles.abilityLabel, styles.abilityRowText, { color: colors.textSecondary }]}>
        {label}
        <Text style={[styles.abilityName, { color: colors.text }]}> — {ability.name}</Text>
      </Text>
      <Text style={[styles.chevron, { color: colors.textSecondary }]}>›</Text>
    </Pressable>
  );
}

/** An Ace's effect or timing, in full. */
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
  wrapper: { gap: Spacing.two },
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
  kind: { fontSize: 14, fontWeight: '600', textAlign: 'center' },
  tags: { fontSize: 13, textAlign: 'center' },
  name: {
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
    // Clear of the corner symbols.
    paddingHorizontal: Spacing.four,
  },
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
  abilityRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, minHeight: 48 },
  abilityRowText: { flex: 1 },
  chevron: { fontSize: 20 },
  abilityLabel: { fontSize: 13, fontWeight: '700', textTransform: 'uppercase' },
  abilityName: { fontSize: 15, fontWeight: '600', textTransform: 'none' },
  abilityText: { fontSize: 15, lineHeight: 21 },
  flavor: { fontSize: 14, fontStyle: 'italic' },
});
