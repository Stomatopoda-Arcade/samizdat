import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { listEvaluatedDecks } from '@/decks/resolve';
import { startHosting } from '@/duel/actions';
import { duelDeckProblem } from '@/duel/eligibility';
import { useDuelStore } from '@/duel/store';

import { useDeckData } from '../decks/useDeckData';
import { Body, ErrorText, Screen, useColors } from '../kit';
import { ListRow } from '../library/parts';
import { Spacing } from '../theme';
import { useAction } from './useAction';

/** Chooses the deck to host or join with. Only complete single-set decks can be chosen. */
export function DuelPick() {
  const router = useRouter();
  const colors = useColors();
  const { mode } = useLocalSearchParams<{ mode: 'host' | 'join' }>();
  const busyDuel = useDuelStore((s) => s.duel !== null);
  const state = useDeckData((db) => listEvaluatedDecks(db), []);
  const host = useAction(async (deckId: string) => {
    await startHosting(deckId);
    router.back();
  });

  function choose(deckId: string) {
    if (mode === 'host') host.run(deckId);
    else router.replace({ pathname: '/duel/scan', params: { purpose: 'offer', deck: deckId } });
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: mode === 'host' ? 'Host with…' : 'Join with…' }} />
      {busyDuel ? (
        <Body>Finish or abandon the current duel before starting another.</Body>
      ) : (
        <Body muted>
          Choose a complete deck whose cards all come from one set. Your opponent may use a
          different set.
        </Body>
      )}
      <ErrorText>{host.error}</ErrorText>
      {state.status === 'error' ? <ErrorText>{state.error}</ErrorText> : null}
      {state.status === 'ready' && state.data.length === 0 ? (
        <Body muted>You have no decks yet. Build one in the Decks tab.</Body>
      ) : null}
      {state.status === 'ready' && !busyDuel
        ? state.data.map(({ deck, evaluation }) => {
            const problem = duelDeckProblem(evaluation);
            const leader = evaluation.slots.leader.resolved?.card.name;
            if (!problem) {
              return (
                <ListRow
                  key={deck.id}
                  title={deck.name}
                  detail={leader ? `Leader: ${leader}` : undefined}
                  onPress={() => choose(deck.id)}
                />
              );
            }
            return (
              <View
                key={deck.id}
                accessibilityState={{ disabled: true }}
                style={[styles.unavailable, { backgroundColor: colors.backgroundElement }]}
              >
                <Text style={[styles.title, { color: colors.textSecondary }]}>{deck.name}</Text>
                <Text style={{ color: colors.textSecondary }}>Unavailable. {problem}</Text>
              </View>
            );
          })
        : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  unavailable: { borderRadius: 12, padding: Spacing.three, gap: 2, opacity: 0.7 },
  title: { fontSize: 17, fontWeight: '600' },
});
