import { useRouter } from 'expo-router';
import { useState } from 'react';

import { isDemoInstalled } from '@/sets/demo';
import { reinstallDemoSet, useLibraryStore } from '@/sets/library';
import { listUniverses } from '@/sets/repository';

import { Body, Button, ErrorText, Screen } from '../kit';
import { ListRow, plural } from './parts';
import { useLibraryData } from './useLibraryData';

export function LibraryHome() {
  const router = useRouter();
  const startError = useLibraryStore((s) => s.startError);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const state = useLibraryData(
    async (db) => ({ universes: await listUniverses(db), demo: await isDemoInstalled(db) }),
    [],
  );

  async function installDemo() {
    setBusy(true);
    setError(null);
    try {
      await reinstallDemoSet();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  if (state.status === 'loading') return <Screen>{null}</Screen>;
  if (state.status === 'error') {
    return (
      <Screen>
        <ErrorText>{state.error}</ErrorText>
      </Screen>
    );
  }

  const { universes, demo } = state.data;
  const importButton = (
    <Button title="Import a set" onPress={() => router.push('/import')} disabled={busy} />
  );
  const builderButton = (
    <Button title="Set builder" variant="secondary" onPress={() => router.push('/drafts')} />
  );
  const demoButton = demo ? null : (
    <Button
      title={universes.length === 0 ? 'Install the demo set' : 'Reinstall the demo set'}
      variant="secondary"
      onPress={installDemo}
      busy={busy}
    />
  );

  return (
    <Screen>
      {universes.length === 0 ? (
        <>
          <Body>Your library is empty.</Body>
          <Body muted>
            Cards come in sets, shared as .zip files. Save a set someone sent you by AirDrop, Nearby
            Share or a messaging app to your device, then import it here. You can also install the
            demo set to look around.
          </Body>
          {importButton}
          {builderButton}
          {demoButton}
        </>
      ) : (
        <>
          <Button title="Search cards" variant="secondary" onPress={() => router.push('/search')} />
          {universes.map((u) => (
            <ListRow
              key={u.id}
              title={u.name}
              detail={plural(u.setCount, 'set')}
              onPress={() => router.push({ pathname: '/universe/[id]', params: { id: u.id } })}
            />
          ))}
          {importButton}
          {builderButton}
          {demoButton}
        </>
      )}
      <ErrorText>{error ?? startError}</ErrorText>
    </Screen>
  );
}
