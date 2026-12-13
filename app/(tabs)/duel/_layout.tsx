import { Stack } from 'expo-router';

export const unstable_settings = { anchor: 'index' };

export default function DuelLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: 'Duel' }} />
      <Stack.Screen name="pick" options={{ title: 'Choose a deck' }} />
      <Stack.Screen name="scan" options={{ title: 'Scan' }} />
      <Stack.Screen name="code" options={{ title: 'Your duel code' }} />
      <Stack.Screen name="counters" options={{ title: 'Counters' }} />
      <Stack.Screen name="countersign/[seq]" options={{ title: 'Countersignature' }} />
      <Stack.Screen name="card/[setId]/[cardId]" options={{ title: 'Card' }} />
    </Stack>
  );
}
