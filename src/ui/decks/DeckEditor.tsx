import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { getDb } from '@/db';
import { checkDeckName } from '@/decks/name';
import { deleteDeck, duplicateDeck, getDeck, renameDeck } from '@/decks/repository';
import { evaluateStoredDeck, type DeckCard } from '@/decks/resolve';
import { SLOT_IDS, type SlotId } from '@/decks/slots';
import { useDecksStore } from '@/decks/store';
import type { SlotResult } from '@/decks/validate';

import { confirm } from '../confirm';
import { Body, Button, ErrorText, Field, Screen, useColors } from '../kit';
import { SectionHeading } from '../library/parts';
import { Spacing } from '../theme';
import { deckSetLabel, slotLabel, slotProblem } from './labels';
import { useDeckData } from './useDeckData';

const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

export function DeckEditor() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const state = useDeckData(
    async (db) => {
      const deck = await getDeck(db, id);
      return deck ? evaluateStoredDeck(db, deck) : null;
    },
    [id],
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
  const { deck, evaluation, set } = state.data;
  const ready = SLOT_IDS.filter((slot) => evaluation.slots[slot].status === 'ok').length;

  async function duplicate() {
    setBusy(true);
    setError(null);
    try {
      const copy = await duplicateDeck(await getDb(), deck.id);
      useDecksStore.getState().bump();
      router.replace({ pathname: '/decks/[id]', params: { id: copy.id } });
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    const ok = await confirm(
      `Delete ${deck.name}?`,
      'The deck is removed from this device. Its cards stay in your library.',
      'Delete',
      true,
    );
    if (!ok) return;
    setBusy(true);
    setError(null);
    try {
      await deleteDeck(await getDb(), deck.id);
      useDecksStore.getState().bump();
      router.back();
    } catch (e) {
      setError(message(e));
      setBusy(false);
    }
  }

  const chooseSet = () =>
    router.push({ pathname: '/decks/choose-set', params: { deckId: deck.id } });
  // A deck without a set takes no cards, so its slots lead to choosing one first.
  const pick = (slot: SlotId) =>
    deck.setId === null
      ? chooseSet()
      : router.push({ pathname: '/decks/[id]/pick/[slot]', params: { id: deck.id, slot } });

  return (
    <Screen>
      <Stack.Screen options={{ title: deck.name }} />
      {/* Keyed by the saved name, so it starts over when the name changes elsewhere. */}
      <NameField key={`${deck.id}:${deck.name}`} deckId={deck.id} name={deck.name} />

      {set ? (
        <>
          <Body muted>Set: {deckSetLabel(set)}</Body>
          <Button title="Change set" variant="secondary" onPress={chooseSet} disabled={busy} />
        </>
      ) : (
        <>
          <Body>
            Choose a set for this deck before adding cards. All of its cards come from it.
          </Body>
          <Button title="Choose a set" onPress={chooseSet} disabled={busy} />
        </>
      )}

      <Body muted={evaluation.complete}>
        {evaluation.complete
          ? '✓ Complete: ready for a duel.'
          : `⚠ Incomplete: ${ready} of ${SLOT_IDS.length} slots ready. Saved as a draft.`}
      </Body>
      <Button
        title="Open reference"
        variant="secondary"
        onPress={() => router.push({ pathname: '/decks/[id]/reference', params: { id: deck.id } })}
      />

      <SectionHeading>Leader</SectionHeading>
      <SlotRow result={evaluation.slots.leader} onPress={() => pick('leader')} />
      <SectionHeading>Characters</SectionHeading>
      {(['spades', 'hearts', 'diamonds', 'clubs'] as const).map((slot) => (
        <SlotRow key={slot} result={evaluation.slots[slot]} onPress={() => pick(slot)} />
      ))}
      <SectionHeading>Aces</SectionHeading>
      {(['aceSpades', 'aceHearts', 'aceDiamonds', 'aceClubs'] as const).map((slot) => (
        <SlotRow key={slot} result={evaluation.slots[slot]} onPress={() => pick(slot)} />
      ))}

      <View style={styles.actions}>
        <Button title="Duplicate deck" variant="secondary" onPress={duplicate} disabled={busy} />
        <Button title="Delete deck" variant="danger" onPress={remove} disabled={busy} />
      </View>
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}

/** Renames as the user finishes editing; an invalid name is shown and not saved. */
function NameField({ deckId, name }: { deckId: string; name: string }) {
  const [value, setValue] = useState(name);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    const checked = checkDeckName(value);
    if (!checked.ok) {
      setError(checked.error);
      return;
    }
    setError(null);
    setValue(checked.name);
    if (checked.name === name) return;
    try {
      await renameDeck(await getDb(), deckId, checked.name);
      useDecksStore.getState().bump();
    } catch (e) {
      setError(message(e));
    }
  }

  return (
    <Field
      label="Deck name"
      value={value}
      onChangeText={setValue}
      onEndEditing={save}
      returnKeyType="done"
      error={error}
    />
  );
}

function SlotRow({ result, onPress }: { result: SlotResult<DeckCard>; onPress: () => void }) {
  const colors = useColors();
  const problem = slotProblem(result.status, result.ref);
  const card = result.resolved;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${slotLabel(result.slot)}: ${card?.card.name ?? ''} ${problem ?? ''}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.slot,
        {
          backgroundColor: colors.backgroundElement,
          borderColor: problem && result.status !== 'empty' ? colors.danger : 'transparent',
          opacity: pressed ? 0.7 : 1,
        },
      ]}
    >
      <View style={styles.slotBody}>
        <Text style={[styles.slotLabel, { color: colors.textSecondary }]}>
          {slotLabel(result.slot)}
        </Text>
        {card ? (
          <Text style={[styles.slotCard, { color: colors.text }]}>
            {card.card.name}
            <Text style={[styles.slotSet, { color: colors.textSecondary }]}>
              {'  '}
              {card.setName}
            </Text>
          </Text>
        ) : null}
        {problem ? (
          <Text
            style={[
              styles.slotProblem,
              { color: result.status === 'empty' ? colors.textSecondary : colors.danger },
            ]}
          >
            {result.status === 'empty' ? 'Empty: tap to choose' : `⚠ ${problem}`}
          </Text>
        ) : null}
      </View>
      <Text style={[styles.chevron, { color: colors.textSecondary }]}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  actions: { gap: Spacing.two, marginTop: Spacing.three },
  slot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    borderRadius: 12,
    borderWidth: 2,
    padding: Spacing.three,
    minHeight: 56,
  },
  slotBody: { flex: 1, gap: 2 },
  slotLabel: { fontSize: 13, fontWeight: '700', textTransform: 'uppercase' },
  slotCard: { fontSize: 17, fontWeight: '600' },
  slotSet: { fontSize: 14, fontWeight: '400' },
  slotProblem: { fontSize: 14 },
  chevron: { fontSize: 24 },
});
