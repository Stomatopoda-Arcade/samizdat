import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { getDb } from '@/db';
import { createUntitledDeck } from '@/decks/repository';
import { listEvaluatedDecks, type EvaluatedDeck } from '@/decks/resolve';
import { useDecksStore } from '@/decks/store';
import { SLOT_IDS } from '@/decks/slots';

import { Body, Button, ErrorText, Screen, useColors } from '../kit';
import { ListRow, plural } from '../library/parts';
import { Spacing } from '../theme';
import { useDeckData } from './useDeckData';

export function DeckList() {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const state = useDeckData((db) => listEvaluatedDecks(db), []);

  async function create() {
    setCreating(true);
    setError(null);
    try {
      const deck = await createUntitledDeck(await getDb());
      useDecksStore.getState().bump();
      router.push({ pathname: '/decks/[id]', params: { id: deck.id } });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setCreating(false);
    }
  }

  return (
    <Screen>
      <Button title="New deck" onPress={create} busy={creating} />
      <ErrorText>{error}</ErrorText>
      {state.status === 'error' ? <ErrorText>{state.error}</ErrorText> : null}
      {state.status === 'ready' && state.data.length === 0 ? (
        <Body muted>
          No decks yet. A deck is a Leader, one Character per suit and one Ace per suit, from any of
          your installed sets.
        </Body>
      ) : null}
      {state.status === 'ready'
        ? state.data.map((item) => (
            <ListRow
              key={item.deck.id}
              title={item.deck.name}
              detail={<DeckSummary item={item} />}
              onPress={() => router.push({ pathname: '/decks/[id]', params: { id: item.deck.id } })}
            />
          ))
        : null}
    </Screen>
  );
}

function DeckSummary({ item }: { item: EvaluatedDeck }) {
  const colors = useColors();
  const { evaluation, universes } = item;
  const leader = evaluation.slots.leader;
  const missing = SLOT_IDS.filter((id) => evaluation.slots[id].status === 'missing').length;
  const leaderText =
    leader.status === 'empty'
      ? 'No Leader yet'
      : leader.resolved
        ? `Leader: ${leader.resolved.card.name}`
        : `Leader missing: ${leader.ref}`;
  const statusText = evaluation.complete
    ? 'Complete'
    : missing > 0
      ? `Incomplete · ${plural(missing, 'missing card')}`
      : 'Incomplete';

  return (
    <View style={styles.summary}>
      <Text style={{ color: colors.textSecondary }}>{leaderText}</Text>
      <Text
        style={[
          styles.status,
          { color: evaluation.complete ? colors.textSecondary : colors.danger },
        ]}
      >
        {evaluation.complete ? '✓ ' : '⚠ '}
        {statusText}
      </Text>
      {universes.length > 0 ? (
        <View style={styles.chips}>
          {universes.map((u) => (
            <Text
              key={u.id}
              style={[styles.chip, { color: colors.text, backgroundColor: colors.background }]}
            >
              {u.name}
            </Text>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  summary: { gap: 2 },
  status: { fontWeight: '600' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.one, marginTop: Spacing.one },
  chip: {
    fontSize: 13,
    borderRadius: 999,
    paddingHorizontal: Spacing.two,
    paddingVertical: 2,
    overflow: 'hidden',
  },
});
