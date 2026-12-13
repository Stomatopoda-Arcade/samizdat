import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, useColorScheme, View } from 'react-native';

import { getDb } from '@/db';
import { listEligibleCards } from '@/decks/picker';
import { getDeck, updateSlot } from '@/decks/repository';
import { isSlotId, type SlotId } from '@/decks/slots';
import { useDecksStore } from '@/decks/store';
import { setFileUri } from '@/sets/library';
import { getCard, getInstalledSet, type SearchResult } from '@/sets/repository';
import { cardRef } from '@/sets/schema';

import { CardView } from '../card/CardView';
import { SUIT_LABEL, SUIT_SYMBOL, suitColor } from '../card/suits';
import { Body, Button, ErrorText, Field, Screen, useColors } from '../kit';
import { SectionHeading } from '../library/parts';
import { useLibraryData } from '../library/useLibraryData';
import { Spacing } from '../theme';
import { slotLabel } from './labels';
import { useDeckData } from './useDeckData';

const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

export function CardPicker() {
  const { id, slot } = useLocalSearchParams<{ id: string; slot: string }>();
  if (!isSlotId(slot)) {
    return (
      <Screen>
        <ErrorText>Unknown deck slot.</ErrorText>
      </Screen>
    );
  }
  return <Picker deckId={id} slot={slot} />;
}

function Picker({ deckId, slot }: { deckId: string; slot: SlotId }) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const deck = useDeckData((db) => getDeck(db, deckId), [deckId]);
  const slots = deck.status === 'ready' ? deck.data?.slots : undefined;
  const setId = deck.status === 'ready' ? (deck.data?.setId ?? null) : null;
  const deckSet = useLibraryData(
    async (db) => (setId ? getInstalledSet(db, setId) : null),
    [setId],
  );
  const cards = useDeckData(
    async (db) => (slots ? listEligibleCards(db, setId, slots, slot, { query }) : []),
    // `slots` is a new object on each deck load; its contents are what matter.
    [JSON.stringify(slots ?? null), setId, slot, query],
  );

  if (deck.status === 'loading') return <Screen>{null}</Screen>;
  if (deck.status === 'error') {
    return (
      <Screen>
        <ErrorText>{deck.error}</ErrorText>
      </Screen>
    );
  }
  if (!deck.data) {
    return (
      <Screen>
        <Body muted>This deck no longer exists.</Body>
      </Screen>
    );
  }
  const current = deck.data.slots[slot];

  async function choose(ref: string | null) {
    setError(null);
    try {
      await updateSlot(await getDb(), deckId, slot, ref);
      useDecksStore.getState().bump();
      router.back();
    } catch (e) {
      setError(message(e));
    }
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: slotLabel(slot) }} />
      {current ? (
        <Button title="Clear this slot" variant="secondary" onPress={() => choose(null)} />
      ) : null}
      <ErrorText>{error}</ErrorText>

      <Field
        label="Search by name or tag"
        value={query}
        onChangeText={setQuery}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        clearButtonMode="while-editing"
      />
      {setId === null ? (
        <Body muted>Choose a set for this deck before adding cards.</Body>
      ) : deckSet.status === 'ready' && !deckSet.data ? (
        <Body muted>
          This deck&apos;s set, {setId}, is not installed. Install it again, or change the
          deck&apos;s set, to choose cards.
        </Body>
      ) : deckSet.status === 'ready' ? (
        <Body muted>Cards from {deckSet.data!.name}, this deck&apos;s set.</Body>
      ) : null}

      {cards.status === 'error' ? <ErrorText>{cards.error}</ErrorText> : null}
      {cards.status === 'ready' &&
      cards.data.length === 0 &&
      deckSet.status === 'ready' &&
      deckSet.data ? (
        <Body muted>
          {query.trim()
            ? 'No cards in this set fit this slot and match your search.'
            : 'No cards in this set fit this slot.'}{' '}
          Cards already in this deck are not offered.
        </Body>
      ) : null}
      {cards.status === 'ready' && cards.data.length > 0 ? (
        <SectionHeading>Tap a card to choose it</SectionHeading>
      ) : null}
      {cards.status === 'ready'
        ? cards.data.map((r) => {
            const ref = cardRef(r.setId, r.cardId);
            return (
              <PickerRow
                key={ref}
                result={r}
                selected={ref === current}
                previewing={ref === preview}
                onChoose={() => choose(ref)}
                onPreview={() => setPreview(ref === preview ? null : ref)}
              />
            );
          })
        : null}
    </Screen>
  );
}

function PickerRow({
  result,
  selected,
  previewing,
  onChoose,
  onPreview,
}: {
  result: SearchResult;
  selected: boolean;
  previewing: boolean;
  onChoose: () => void;
  onPreview: () => void;
}) {
  const colors = useColors();
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  return (
    <View style={styles.item}>
      <View style={[styles.row, { backgroundColor: colors.backgroundElement }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Choose ${result.name}`}
          accessibilityState={{ selected }}
          onPress={onChoose}
          style={({ pressed }) => [styles.choose, { opacity: pressed ? 0.7 : 1 }]}
        >
          <Text style={{ fontSize: 24, color: suitColor(result.suit, scheme) }}>
            {SUIT_SYMBOL[result.suit]}
          </Text>
          <View style={styles.body}>
            <Text style={[styles.title, { color: colors.text }]}>
              {selected ? '✓ ' : ''}
              {result.name}
            </Text>
            <Text style={{ color: colors.textSecondary }}>
              {SUIT_LABEL[result.suit]} · {result.setName} · {result.universeName}
            </Text>
          </View>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={previewing ? `Hide ${result.name} details` : `${result.name} details`}
          accessibilityState={{ expanded: previewing }}
          onPress={onPreview}
          hitSlop={8}
          style={styles.info}
        >
          <Text style={[styles.infoText, { color: colors.accent }]}>
            {previewing ? 'Hide' : 'Details'}
          </Text>
        </Pressable>
      </View>
      {previewing ? <Preview setId={result.setId} cardId={result.cardId} /> : null}
    </View>
  );
}

function Preview({ setId, cardId }: { setId: string; cardId: string }) {
  const state = useLibraryData((db) => getCard(db, setId, cardId), [setId, cardId]);
  if (state.status !== 'ready' || !state.data) return null;
  const found = state.data;
  return (
    <CardView
      card={found.card}
      frameUri={setFileUri(found.dir, found.frame)}
      artUri={setFileUri(found.dir, found.card.image)}
    />
  );
}

const styles = StyleSheet.create({
  item: { gap: Spacing.two },
  row: { flexDirection: 'row', alignItems: 'center', borderRadius: 12, minHeight: 56 },
  choose: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
  },
  body: { flex: 1, gap: 2 },
  title: { fontSize: 17, fontWeight: '600' },
  info: { paddingHorizontal: Spacing.three, alignSelf: 'stretch', justifyContent: 'center' },
  infoText: { fontSize: 15, fontWeight: '600' },
});
