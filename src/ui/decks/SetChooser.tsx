import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';

import { getDb, type Db } from '@/db';
import { createUntitledDeck, getDeck, setDeckSet } from '@/decks/repository';
import { SLOT_IDS } from '@/decks/slots';
import { useDecksStore } from '@/decks/store';
import { listSets, listUniverses, type SetSummary } from '@/sets/repository';

import { confirm } from '../confirm';
import { Body, Button, ErrorText, Screen } from '../kit';
import { ListRow, plural, SectionHeading } from '../library/parts';
import { useLibraryData } from '../library/useLibraryData';
import { useDeckData } from './useDeckData';

const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** Installed sets grouped by universe, universes and sets by name. */
async function setsByUniverse(db: Db) {
  const universes = await listUniverses(db);
  const groups: { id: string; name: string; sets: SetSummary[] }[] = [];
  for (const u of universes)
    groups.push({ id: u.id, name: u.name, sets: await listSets(db, u.id) });
  return groups;
}

/**
 * Picks the set a deck uses. Without a `deckId` it creates a new deck of the chosen set; with
 * one it changes that deck's set, which empties its slots (after confirming, if any are filled).
 */
export function SetChooser() {
  const router = useRouter();
  const { deckId } = useLocalSearchParams<{ deckId?: string }>();
  const groups = useLibraryData((db) => setsByUniverse(db), []);
  const deck = useDeckData(async (db) => (deckId ? getDeck(db, deckId) : null), [deckId]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function choose(setId: string) {
    setError(null);
    const current = deck.status === 'ready' ? deck.data : null;
    if (deckId && !current) return;
    if (current?.setId === setId) {
      router.back();
      return;
    }
    if (current && SLOT_IDS.some((slot) => current.slots[slot] !== null)) {
      const ok = await confirm(
        'Change set?',
        'A deck uses cards from one set, so all nine slots will be emptied.',
        'Change set',
        true,
      );
      if (!ok) return;
    }
    setBusy(true);
    try {
      const db = await getDb();
      if (current) {
        await setDeckSet(db, current.id, setId);
        useDecksStore.getState().bump();
        router.back();
      } else {
        const created = await createUntitledDeck(db, setId);
        useDecksStore.getState().bump();
        // Back from the new deck returns to the list, not to this chooser.
        router.replace({ pathname: '/decks/[id]', params: { id: created.id } });
      }
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }

  const title = deckId ? 'Change set' : 'Choose a set';
  if (groups.status === 'loading' || deck.status === 'loading') {
    return <Screen>{null}</Screen>;
  }
  const loadError =
    groups.status === 'error' ? groups.error : deck.status === 'error' ? deck.error : null;
  if (loadError) {
    return (
      <Screen>
        <ErrorText>{loadError}</ErrorText>
      </Screen>
    );
  }
  if (deckId && deck.status === 'ready' && !deck.data) {
    return (
      <Screen>
        <Body muted>This deck no longer exists.</Body>
      </Screen>
    );
  }
  const current = deck.status === 'ready' ? deck.data : null;

  return (
    <Screen>
      <Stack.Screen options={{ title }} />
      {groups.status === 'ready' && groups.data.length === 0 ? (
        <>
          <Body muted>Install a set before building a deck. A deck uses cards from one set.</Body>
          <Button title="Import a set" onPress={() => router.push('/import')} />
        </>
      ) : (
        <Body muted>
          A deck uses cards from one set, of any universe. Choose the set for this deck.
        </Body>
      )}
      <ErrorText>{error}</ErrorText>
      {groups.status === 'ready'
        ? groups.data.map((u) => (
            <SetGroup
              key={u.id}
              name={u.name}
              sets={u.sets}
              currentSetId={current?.setId ?? null}
              disabled={busy}
              onChoose={choose}
            />
          ))
        : null}
    </Screen>
  );
}

function SetGroup({
  name,
  sets,
  currentSetId,
  disabled,
  onChoose,
}: {
  name: string;
  sets: SetSummary[];
  currentSetId: string | null;
  disabled: boolean;
  onChoose: (setId: string) => void;
}) {
  return (
    <>
      <SectionHeading>{name}</SectionHeading>
      {sets.map((s) => (
        <ListRow
          key={s.id}
          title={s.name}
          detail={`${s.id === currentSetId ? 'Current set · ' : ''}${plural(
            s.characterCount,
            'Character',
          )} · ${plural(s.aceCount, 'Ace')}`}
          onPress={() => {
            if (!disabled) onChoose(s.id);
          }}
        />
      ))}
    </>
  );
}
