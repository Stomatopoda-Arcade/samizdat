import { useRouter } from 'expo-router';
import { useState } from 'react';

import { applyImport, BackupError, parseEnvelope, prepareImport } from '@/backup';
import { pickBackupFile } from '@/backup/files';
import { getDb } from '@/db';
import { useIdentityStore } from '@/identity/store';

import { confirm } from './confirm';
import { Body, Button, ErrorText, Field, Screen } from './kit';

function message(e: unknown): string {
  if (e instanceof BackupError) return e.message;
  return `Import failed: ${e instanceof Error ? e.message : String(e)}`;
}

export function ImportBackup() {
  const router = useRouter();
  const current = useIdentityStore((s) => s.identity);
  const setIdentity = useIdentityStore((s) => s.setIdentity);
  const [fileText, setFileText] = useState<string | null>(null);
  const [passphrase, setPassphrase] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);

  async function choose() {
    setError(null);
    try {
      const text = await pickBackupFile();
      if (text === null) return;
      parseEnvelope(text); // Reject non-backups and newer versions before asking for a passphrase.
      setFileText(text);
    } catch (e) {
      setFileText(null);
      setError(message(e));
    }
  }

  async function restore() {
    if (!fileText) return;
    setError(null);
    setProgress(0);
    try {
      const prepared = await prepareImport(fileText, passphrase, {
        onProgress: (p) => setProgress(p),
      });
      setProgress(null);
      if (current) {
        const replace = await confirm(
          'Replace your Samizdat ID?',
          `Your current ID, ${current.displayName} (${current.fingerprint}), will be replaced by ` +
            `${prepared.identity.displayName} (${prepared.identity.fingerprint}) from the backup. ` +
            'Your current ID is lost unless you have a backup of it.',
          'Replace',
          true,
        );
        if (!replace) return;
      }
      setProgress(1);
      const restored = await applyImport(await getDb(), prepared);
      setIdentity(restored);
      // From onboarding, the root layout now switches to the primary navigation.
      if (current) router.back();
    } catch (e) {
      setError(message(e));
    } finally {
      setProgress(null);
    }
  }

  const busy = progress !== null;
  return (
    <Screen>
      <Body>Choose a .samizdat-backup file, then enter the passphrase it was exported with.</Body>
      <Button
        title={fileText ? 'Choose a different file' : 'Choose backup file'}
        variant={fileText ? 'secondary' : 'primary'}
        onPress={choose}
        disabled={busy}
      />
      {fileText ? (
        <>
          <Field
            label="Passphrase"
            value={passphrase}
            onChangeText={setPassphrase}
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            textContentType="password"
            editable={!busy}
            onSubmitEditing={restore}
          />
          {busy ? <Body muted>Decrypting… {Math.round((progress ?? 0) * 100)}%</Body> : null}
          <Button
            title="Restore"
            onPress={restore}
            busy={busy}
            disabled={passphrase.length === 0}
          />
        </>
      ) : null}
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}
