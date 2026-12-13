import { Stack, useLocalSearchParams, useRouter } from 'expo-router';

import { setFileUri } from '@/sets/library';
import { getCard } from '@/sets/repository';

import { CardView } from '../card/CardView';
import { Body, Card, ErrorText, Screen } from '../kit';
import { ListRow } from './parts';
import { useLibraryData } from './useLibraryData';

export function CardDetail() {
  const router = useRouter();
  const { setId, cardId } = useLocalSearchParams<{ setId: string; cardId: string }>();
  const state = useLibraryData((db) => getCard(db, setId, cardId), [setId, cardId]);

  if (state.status === 'loading') return <Screen>{null}</Screen>;
  if (state.status === 'error') {
    return (
      <Screen>
        <ErrorText>{state.error}</ErrorText>
      </Screen>
    );
  }
  const found = state.data;
  if (!found) {
    return (
      <Screen>
        <Body muted>This card is not installed.</Body>
      </Screen>
    );
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: found.card.name }} />
      <CardView
        card={found.card}
        frameUri={setFileUri(found.dir, found.frame)}
        artUri={setFileUri(found.dir, found.card.image)}
      />
      <Card>
        <ListRow
          title={found.setName}
          detail={`Set · ${found.universeName}`}
          onPress={() => router.push({ pathname: '/set/[id]', params: { id: found.setId } })}
        />
      </Card>
    </Screen>
  );
}
