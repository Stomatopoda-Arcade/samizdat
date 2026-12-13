import { Stack } from 'expo-router';

export default function ProfileLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: 'Profile' }} />
      <Stack.Screen name="export" options={{ title: 'Export backup' }} />
      <Stack.Screen name="import" options={{ title: 'Restore from backup' }} />
    </Stack>
  );
}
