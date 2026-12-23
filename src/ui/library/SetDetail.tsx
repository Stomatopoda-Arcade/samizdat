import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Text, useColorScheme } from 'react-native';

import { getDb } from '@/db';
import { countDecksUsingSet } from '@/decks/repository';
import { shortHash } from '@/sets/hash';
import { removeInstalledSet } from '@/sets/library';
import { getInstalledSet, listCards } from '@/sets/repository';
import { SUITS, type CardKind, type Suit } from '@/sets/schema';

import { SUIT_LABEL, SUIT_SYMBOL, suitColor } from '../card/suits';
import { confirm } from '../confirm';
import { Body, Button, Card, ErrorText, Screen } from '../kit';
import { Chip, ChipRow, Detail, ListRow, SectionHeading } from './parts';
import { useLibraryData } from './useLibraryData';

export function SetDetail() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [suit, setSuit] = useState<Suit | null>(null);
  const [kind, setKind] = useState<CardKind | null>(null);
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const state = useLibraryData(
    async (db) => ({ set: await getInstalledSet(db, id), cards: await listCards(db, id) }),
    [id],
  );

  if (state.status === 'loading') return <Screen>{null}</Screen>;
  if (state.status === 'error') {
    return (
      <Screen>
        <ErrorText>{state.error}</ErrorText>
      </Screen>
    );
  }
  const { set, cards } = state.data;
  if (!set) {
    return (
      <Screen>
        <Body muted>This set is not installed.</Body>
      </Screen>
    );
  }
  const { manifest } = set;

  async function remove() {
    if (!set) return;
    const decks = await countDecksUsingSet(await getDb(), set.id);
    const ok = await confirm(
      `Remove ${set.name}?`,
      `Its ${cards.length} cards and images are deleted from this device. ` +
        'You can import the set again later.' +
        (decks > 0
          ? ` ${decks === 1 ? '1 deck uses' : `${decks} decks use`} its cards and will show ` +
            'them as missing until the set is installed again.'
          : ''),
      'Remove',
      true,
    );
    if (!ok) return;
    setRemoving(true);
    setError(null);
    try {
      await removeInstalledSet(set.id);
      router.dismissTo('/');
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setRemoving(false);
    }
  }

  const shown = cards.filter((c) => (!suit || c.suit === suit) && (!kind || c.kind === kind));

  return (
    <Screen>
      <Stack.Screen options={{ title: set.name }} />
      <Card>
        {manifest.description ? <Body>{manifest.description}</Body> : null}
        <Detail label="Version" value={set.version} />
        {manifest.authors && manifest.authors.length > 0 ? (
          <Detail
            label={manifest.authors.length === 1 ? 'Author' : 'Authors'}
            value={manifest.authors.join(', ')}
          />
        ) : null}
        {manifest.license ? <Detail label="License" value={manifest.license} /> : null}
        <Detail label="Content hash" value={shortHash(set.contentHash)} mono />
      </Card>

      <ChipRow>
        <Chip label="All suits" selected={!suit} onPress={() => setSuit(null)} />
        {SUITS.map((s) => (
          <Chip
            key={s}
            label={SUIT_SYMBOL[s]}
            accessibilityLabel={SUIT_LABEL[s]}
            selected={suit === s}
            onPress={() => setSuit(s)}
          />
        ))}
      </ChipRow>
      <ChipRow>
        <Chip label="All cards" selected={!kind} onPress={() => setKind(null)} />
        <Chip
          label="Characters"
          selected={kind === 'character'}
          onPress={() => setKind('character')}
        />
        <Chip label="Aces" selected={kind === 'ace'} onPress={() => setKind('ace')} />
      </ChipRow>

      {SUITS.map((s) => {
        const inSuit = shown.filter((c) => c.suit === s);
        if (inSuit.length === 0) return null;
        return [
          <SectionHeading key={s}>
            {SUIT_SYMBOL[s]} {SUIT_LABEL[s]}
          </SectionHeading>,
          ...inSuit.map((c) => (
            <ListRow
              key={`${s}/${c.id}`}
              title={c.name}
              detail={
                c.kind === 'character'
                  ? `Character · ${c.baseAttack} Attack / ${c.baseDefense} Defense`
                  : 'Ace'
              }
              leading={
                <Text style={{ fontSize: 24, color: suitColor(s, scheme) }}>{SUIT_SYMBOL[s]}</Text>
              }
              onPress={() =>
                router.push({
                  pathname: '/card/[setId]/[cardId]',
                  params: { setId: set.id, cardId: c.id },
                })
              }
            />
          )),
        ];
      })}
      {shown.length === 0 ? <Body muted>No cards match these filters.</Body> : null}

      <Button
        title="Export PDF"
        variant="secondary"
        onPress={() => router.push({ pathname: '/print/[setId]', params: { setId: set.id } })}
        disabled={removing}
      />
      <Button
        title="Edit a copy"
        variant="secondary"
        onPress={() => router.push({ pathname: '/copy/[setId]', params: { setId: set.id } })}
        disabled={removing}
      />
      <Button title="Remove set" variant="danger" onPress={remove} busy={removing} />
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}
