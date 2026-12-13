import { Stack } from 'expo-router';

// Screens opened directly (such as a deck's reference) still have the list to go back to.
export const unstable_settings = { anchor: 'index' };

export default function DecksLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: 'Decks' }} />
      <Stack.Screen name="choose-set" options={{ title: 'Choose a set' }} />
      <Stack.Screen name="[id]/index" options={{ title: 'Deck' }} />
      <Stack.Screen name="[id]/pick/[slot]" options={{ title: 'Choose a card' }} />
      <Stack.Screen name="[id]/reference" options={{ title: 'Reference' }} />
      <Stack.Screen name="card/[setId]/[cardId]" options={{ title: 'Card' }} />
    </Stack>
  );
}
