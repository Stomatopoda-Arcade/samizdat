import { Stack } from 'expo-router';

export const unstable_settings = { anchor: 'welcome' };

export default function OnboardingLayout() {
  return (
    <Stack>
      <Stack.Screen name="welcome" options={{ headerShown: false }} />
      <Stack.Screen name="create" options={{ title: 'New ID' }} />
      <Stack.Screen name="restore" options={{ title: 'Restore from backup' }} />
    </Stack>
  );
}
