import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { DISPLAY_NAME_MAX, validateDisplayName } from '@/identity/displayName';
import { useIdentityStore } from '@/identity/store';

import { Body, Button, Card, Field, FingerprintText, Screen, Title } from './kit';
import { Spacing } from './theme';

export function Profile() {
  const router = useRouter();
  const identity = useIdentityStore((s) => s.identity);
  const rename = useIdentityStore((s) => s.rename);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!identity) return null;

  async function save() {
    const result = validateDisplayName(name);
    if (!result.ok) {
      setNameError(result.error);
      return;
    }
    setBusy(true);
    try {
      await rename(result.value);
      setEditing(false);
    } catch (e) {
      setNameError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Card>
        {editing ? (
          <>
            <Field
              label="Display name"
              value={name}
              onChangeText={(text) => {
                setName(text);
                setNameError(null);
              }}
              error={nameError}
              autoFocus
              autoCapitalize="words"
              autoCorrect={false}
              maxLength={DISPLAY_NAME_MAX * 4}
              onSubmitEditing={save}
            />
            <View style={{ flexDirection: 'row', gap: Spacing.two }}>
              <View style={{ flex: 1 }}>
                <Button title="Cancel" variant="secondary" onPress={() => setEditing(false)} />
              </View>
              <View style={{ flex: 1 }}>
                <Button title="Save" onPress={save} busy={busy} />
              </View>
            </View>
          </>
        ) : (
          <>
            <Title>{identity.displayName}</Title>
            <Button
              title="Change name"
              variant="secondary"
              onPress={() => {
                setName(identity.displayName);
                setNameError(null);
                setEditing(true);
              }}
            />
          </>
        )}
        <Body muted>Fingerprint</Body>
        <FingerprintText value={identity.fingerprint} />
        <Body muted>Compare fingerprints in person to be sure who you are playing.</Body>
      </Card>

      {identity.backupExportedAt === null ? (
        <Card>
          <Body>
            You haven&apos;t exported a backup yet. If you lose this device or uninstall the app,
            your Samizdat ID is gone for good.
          </Body>
        </Card>
      ) : null}
      <Button title="Export backup" onPress={() => router.push('/profile/export')} />
      <Button
        title="Restore from backup"
        variant="secondary"
        onPress={() => router.push('/profile/import')}
      />
    </Screen>
  );
}
