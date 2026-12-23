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
      <Stack.Screen name="print/[setId]" options={{ title: 'Export PDF' }} />
      <Stack.Screen name="copy/[setId]" options={{ title: 'Edit a copy' }} />
      <Stack.Screen name="drafts/index" options={{ title: 'Set builder' }} />
      <Stack.Screen name="drafts/new" options={{ title: 'New set' }} />
      <Stack.Screen name="drafts/[draftId]/index" options={{ title: 'Draft' }} />
      <Stack.Screen name="drafts/[draftId]/details" options={{ title: 'Set details' }} />
      <Stack.Screen name="drafts/[draftId]/frames" options={{ title: 'Suit frames' }} />
      <Stack.Screen name="drafts/[draftId]/card/[cardId]" options={{ title: 'Card' }} />
      <Stack.Screen name="drafts/[draftId]/release" options={{ title: 'Release' }} />
    </Stack>
  );
}
