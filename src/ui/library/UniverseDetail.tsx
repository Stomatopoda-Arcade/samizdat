import { Stack, useLocalSearchParams, useRouter } from 'expo-router';

import { getUniverse, listSets } from '@/sets/repository';

import { Body, ErrorText, Screen } from '../kit';
import { ListRow, plural } from './parts';
import { useLibraryData } from './useLibraryData';

export function UniverseDetail() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const state = useLibraryData(
    async (db) => ({ universe: await getUniverse(db, id), sets: await listSets(db, id) }),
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
  const { universe, sets } = state.data;
  if (!universe) {
    return (
      <Screen>
        <Body muted>This universe has no installed sets.</Body>
      </Screen>
    );
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: universe.name }} />
      {universe.description ? <Body>{universe.description}</Body> : null}
      {sets.map((s) => (
        <ListRow
          key={s.id}
          title={s.name}
          detail={[
            `Version ${s.version}`,
            s.authors.length > 0 ? `by ${s.authors.join(', ')}` : null,
            `${plural(s.characterCount, 'Character')} · ${plural(s.aceCount, 'Ace')}`,
          ]
            .filter(Boolean)
            .join('\n')}
          onPress={() => router.push({ pathname: '/set/[id]', params: { id: s.id } })}
        />
      ))}
    </Screen>
  );
}
