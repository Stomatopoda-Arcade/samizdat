import { Stack } from 'expo-router';

// A section opened directly still has the contents to go back to.
export const unstable_settings = { anchor: 'index' };

export default function RulesLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: 'Rules' }} />
      <Stack.Screen name="[slug]" options={{ title: 'Rules' }} />
    </Stack>
  );
}
