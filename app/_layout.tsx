import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';

import { useIdentityStore } from '@/identity/store';
import { startLibrary } from '@/sets/library';
import { Body, Button, Screen, Title } from '@/ui/kit';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const status = useIdentityStore((s) => s.status);
  const hasIdentity = useIdentityStore((s) => s.identity !== null);
  const loadError = useIdentityStore((s) => s.loadError);
  const load = useIdentityStore((s) => s.load);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (status !== 'loading') SplashScreen.hideAsync();
  }, [status]);

  // Once a Samizdat ID exists (at launch, or right after setup): tidy set storage and
  // install the demo set on first run.
  useEffect(() => {
    if (hasIdentity) startLibrary();
  }, [hasIdentity]);

  if (status === 'loading') return null;

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      {status === 'error' ? (
        <Screen>
          <Title>Samizdat couldn&apos;t start</Title>
          <Body muted>{loadError}</Body>
          <Button title="Try again" onPress={load} />
        </Screen>
      ) : (
        // With no Samizdat ID only the setup flow is reachable; with one, only the app.
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Protected guard={hasIdentity}>
            <Stack.Screen name="(tabs)" />
          </Stack.Protected>
          <Stack.Protected guard={!hasIdentity}>
            <Stack.Screen name="(onboarding)" />
          </Stack.Protected>
        </Stack>
      )}
    </ThemeProvider>
  );
}
