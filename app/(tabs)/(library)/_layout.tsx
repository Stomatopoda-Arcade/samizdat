import { Stack } from 'expo-router';

// Screens opened directly (such as a card reference) still have the Library to go back to.
export const unstable_settings = { anchor: 'index' };

export default function LibraryLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: 'Library' }} />
      <Stack.Screen name="universe/[id]" options={{ title: 'Universe' }} />
      <Stack.Screen name="set/[id]" options={{ title: 'Set' }} />
      <Stack.Screen name="card/[setId]/[cardId]" options={{ title: 'Card' }} />
      <Stack.Screen name="search" options={{ title: 'Search cards' }} />
      <Stack.Screen name="import" options={{ title: 'Import a set' }} />
    </Stack>
  );
}
