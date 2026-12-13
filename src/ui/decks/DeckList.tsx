import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { listEvaluatedDecks, type EvaluatedDeck } from '@/decks/resolve';
import { SLOT_IDS } from '@/decks/slots';

import { Body, Button, ErrorText, Screen, useColors } from '../kit';
import { ListRow, plural } from '../library/parts';
import { deckSetLabel } from './labels';
import { useDeckData } from './useDeckData';

export function DeckList() {
  const router = useRouter();
  const state = useDeckData((db) => listEvaluatedDecks(db), []);

  return (
    <Screen>
      <Button title="New deck" onPress={() => router.push('/decks/choose-set')} />
      {state.status === 'error' ? <ErrorText>{state.error}</ErrorText> : null}
      {state.status === 'ready' && state.data.length === 0 ? (
        <Body muted>
          No decks yet. A deck is a Leader, one Character per suit and one Ace per suit, all from
          one of your installed sets.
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
  const { evaluation, set } = item;
  const leader = evaluation.slots.leader;
  const missing = SLOT_IDS.filter((id) => evaluation.slots[id].status === 'missing').length;
  const leaderText =
    leader.status === 'empty'
      ? 'No Leader yet'
      : leader.resolved
        ? `Leader: ${leader.resolved.card.name}`
        : `Leader missing: ${leader.ref}`;
  const wrongSet = SLOT_IDS.filter((id) => evaluation.slots[id].status === 'wrong-set').length;
  const problems = [
    missing > 0 ? plural(missing, 'missing card') : null,
    wrongSet > 0 ? `${plural(wrongSet, 'card')} from another set` : null,
  ].filter((p) => p !== null);
  const statusText = evaluation.complete ? 'Complete' : ['Incomplete', ...problems].join(' · ');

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
      <Text style={{ color: colors.textSecondary }}>{deckSetLabel(set)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  summary: { gap: 2 },
  status: { fontWeight: '600' },
});
