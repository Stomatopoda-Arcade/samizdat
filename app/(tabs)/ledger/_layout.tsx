import { Stack } from 'expo-router';

export const unstable_settings = { anchor: 'index' };

export default function LedgerLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: 'Ledger' }} />
      <Stack.Screen name="[seq]" options={{ title: 'Duel' }} />
      <Stack.Screen name="countersign/[seq]" options={{ title: 'Countersignature' }} />
    </Stack>
  );
}
