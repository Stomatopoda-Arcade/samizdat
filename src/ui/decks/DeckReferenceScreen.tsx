import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback } from 'react';

import { getDeck } from '@/decks/repository';
import { evaluateStoredDeck } from '@/decks/resolve';
import { parseCardRef } from '@/sets/schema';

import { Body, ErrorText, Screen } from '../kit';
import { DeckReference } from './DeckReference';
import { useDeckData } from './useDeckData';

const KEEP_AWAKE_TAG = 'deck-reference';

/** Keeps the screen on while the calling screen is focused, for reading at the table. */
export function useKeepAwakeWhileFocused(tag: string) {
  useFocusEffect(
    useCallback(() => {
      // Not every device can keep the screen on; the reference still works without it.
      activateKeepAwakeAsync(tag).catch(() => {});
      return () => {
        deactivateKeepAwake(tag).catch(() => {});
      };
    }, [tag]),
  );
}

export function DeckReferenceScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const state = useDeckData(
    async (db) => {
      const deck = await getDeck(db, id);
      return deck ? evaluateStoredDeck(db, deck) : null;
    },
    [id],
  );
  useKeepAwakeWhileFocused(KEEP_AWAKE_TAG);

  if (state.status === 'loading') return <Screen>{null}</Screen>;
  if (state.status === 'error') {
    return (
      <Screen>
        <ErrorText>{state.error}</ErrorText>
      </Screen>
    );
  }
  if (!state.data) {
    return (
      <Screen>
        <Body muted>This deck no longer exists.</Body>
      </Screen>
    );
  }
  const { deck, evaluation } = state.data;

  return (
    <Screen>
      <Stack.Screen options={{ title: deck.name }} />
      {evaluation.complete ? null : (
        <Body muted>This deck is incomplete. Empty and missing slots are shown in place.</Body>
      )}
      <DeckReference
        slots={evaluation.slots}
        onPressCard={(ref) => {
          const parsed = parseCardRef(ref);
          if (!parsed) return;
          // Pushed onto this stack, so going back returns to the same scroll position.
          router.push({ pathname: '/decks/card/[setId]/[cardId]', params: parsed });
        }}
      />
    </Screen>
  );
}
