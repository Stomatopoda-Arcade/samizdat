import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Text, useColorScheme } from 'react-native';

import { searchCards } from '@/sets/repository';

import { SUIT_LABEL, SUIT_SYMBOL, suitColor } from '../card/suits';
import { Body, ErrorText, Field, Screen } from '../kit';
import { ListRow } from './parts';
import { useLibraryData } from './useLibraryData';

export function SearchCards() {
  const router = useRouter();
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const [query, setQuery] = useState('');
  const state = useLibraryData((db) => searchCards(db, query), [query]);
  const searching = query.trim().length > 0;

  return (
    <Screen>
      <Field
        label="Search by name or tag"
        value={query}
        onChangeText={setQuery}
        autoFocus
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        clearButtonMode="while-editing"
      />
      {state.status === 'error' ? <ErrorText>{state.error}</ErrorText> : null}
      {state.status === 'ready' && searching && state.data.length === 0 ? (
        <Body muted>No cards match “{query.trim()}”.</Body>
      ) : null}
      {state.status === 'ready'
        ? state.data.map((r) => (
            <ListRow
              key={`${r.setId}/${r.cardId}`}
              title={r.name}
              detail={`${SUIT_LABEL[r.suit]} ${r.kind === 'ace' ? 'Ace' : 'Character'} · ${r.setName} · ${r.universeName}`}
              leading={
                <Text style={{ fontSize: 24, color: suitColor(r.suit, scheme) }}>
                  {SUIT_SYMBOL[r.suit]}
                </Text>
              }
              onPress={() =>
                router.push({
                  pathname: '/card/[setId]/[cardId]',
                  params: { setId: r.setId, cardId: r.cardId },
                })
              }
            />
          ))
        : null}
    </Screen>
  );
}
