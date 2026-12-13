import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { Pressable, StyleSheet, Text, useColorScheme, View } from 'react-native';

import type { SuitStat } from '@/counters/model';
import { useCountersStore } from '@/counters/store';
import { SUITS, type Suit } from '@/sets/schema';

import { SUIT_LABEL, SUIT_SYMBOL, suitColor } from '../card/suits';
import { confirm } from '../confirm';
import { Body, Button, Card, ErrorText, Screen, useColors } from '../kit';
import { Spacing } from '../theme';
import { useKeepAwakeWhileFocused } from '../useKeepAwake';

const KEEP_AWAKE_TAG = 'counters';

const STAT_LABEL: Record<SuitStat, string> = { attack: 'Attack', defense: 'Defense' };

/** Manual counters for this player's suit columns and Leader HP. Aids only: nothing is enforced. */
export function CountersScreen() {
  const status = useCountersStore((s) => s.status);
  const counters = useCountersStore((s) => s.counters);
  const error = useCountersStore((s) => s.error);
  const store = useCountersStore.getState;
  useKeepAwakeWhileFocused(KEEP_AWAKE_TAG);

  useFocusEffect(
    useCallback(() => {
      useCountersStore.getState().load();
    }, []),
  );

  if (status === 'loading') return <Screen>{null}</Screen>;

  async function onReset() {
    const ok = await confirm(
      'Reset counters?',
      'Every suit goes back to 0/1 and your Leader to 20 HP.',
      'Reset',
      true,
    );
    if (ok) store().reset();
  }

  return (
    <Screen>
      <ErrorText>{error}</ErrorText>
      <LeaderCounter hp={counters.leader} onStep={(delta) => store().stepLeader(delta)} />
      <View style={styles.grid}>
        {SUITS.map((suit) => (
          <SuitCounter
            key={suit}
            suit={suit}
            attack={counters.suits[suit].attack}
            defense={counters.suits[suit].defense}
            onStep={(stat, delta) => store().stepSuit(suit, stat, delta)}
          />
        ))}
      </View>
      <Button title="Reset counters" variant="danger" onPress={onReset} />
    </Screen>
  );
}

function LeaderCounter({ hp, onStep }: { hp: number; onStep: (delta: number) => void }) {
  const colors = useColors();
  return (
    <Card>
      <Body muted>Leader HP</Body>
      <Text
        accessibilityLabel={`Leader ${hp} HP`}
        style={[styles.leaderValue, { color: hp === 0 ? colors.danger : colors.text }]}
      >
        {hp}
      </Text>
      {hp === 0 ? (
        <Text style={[styles.defeated, { color: colors.danger }]}>Leader defeated</Text>
      ) : null}
      <View style={styles.row}>
        <StepButton label="Leader HP, add 1" text="+1" onPress={() => onStep(1)} />
        <StepButton label="Leader HP, subtract 1" text="−1" main onPress={() => onStep(-1)} />
      </View>
    </Card>
  );
}

function SuitCounter({
  suit,
  attack,
  defense,
  onStep,
}: {
  suit: Suit;
  attack: number;
  defense: number;
  onStep: (stat: SuitStat, delta: number) => void;
}) {
  const colors = useColors();
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const name = SUIT_LABEL[suit];
  return (
    <View style={[styles.suit, { backgroundColor: colors.backgroundElement }]}>
      <Text style={[styles.suitName, { color: suitColor(suit, scheme) }]}>
        {SUIT_SYMBOL[suit]} {name}
      </Text>
      <Text
        accessibilityLabel={`${name} ${attack} Attack, ${defense} Defense`}
        style={[styles.suitValue, { color: colors.text }]}
      >
        {attack}/{defense}
      </Text>
      {(['attack', 'defense'] as const).map((stat) => (
        <View key={stat} style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
            {STAT_LABEL[stat]}
          </Text>
          <View style={styles.row}>
            <StepButton
              label={`${name} ${STAT_LABEL[stat]}, subtract 1`}
              text="−1"
              onPress={() => onStep(stat, -1)}
            />
            <StepButton
              label={`${name} ${STAT_LABEL[stat]}, add 1`}
              text="+1"
              main
              onPress={() => onStep(stat, 1)}
            />
          </View>
        </View>
      ))}
    </View>
  );
}

/** A counter step. The main step is the large one; the other is a smaller correction. */
function StepButton({
  label,
  text,
  main,
  onPress,
}: {
  label: string;
  text: string;
  main?: boolean;
  onPress: () => void;
}) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.step,
        main ? styles.stepMain : styles.stepSecondary,
        {
          backgroundColor: main ? colors.accent : colors.background,
          opacity: pressed ? 0.7 : 1,
        },
      ]}
    >
      <Text style={[styles.stepText, { color: main ? '#ffffff' : colors.text }]}>{text}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  leaderValue: { fontSize: 72, fontWeight: '700', textAlign: 'center' },
  defeated: { fontSize: 18, fontWeight: '600', textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
  suit: {
    flexGrow: 1,
    flexBasis: '45%',
    minWidth: 150,
    borderRadius: 14,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  suitName: { fontSize: 18, fontWeight: '600' },
  suitValue: { fontSize: 40, fontWeight: '700', textAlign: 'center' },
  statRow: { gap: Spacing.one },
  statLabel: { fontSize: 14, fontWeight: '600' },
  row: { flexDirection: 'row', gap: Spacing.two, alignItems: 'stretch' },
  step: { minHeight: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  stepMain: { flex: 2 },
  stepSecondary: { flex: 1 },
  stepText: { fontSize: 20, fontWeight: '700' },
});
