import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';

import { BackupError, checkPassphrase, exportBackup, MIN_PASSPHRASE_LENGTH } from '@/backup';
import { shareBackupFile } from '@/backup/files';
import { countDrafts } from '@/builder/repository';
import { getDb } from '@/db';
import { useIdentityStore } from '@/identity/store';

import { Body, Button, Card, ErrorText, Field, Screen } from './kit';

export function ExportBackup() {
  const router = useRouter();
  const markBackupExported = useIdentityStore((s) => s.markBackupExported);
  const [passphrase, setPassphrase] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [passError, setPassError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [hasDrafts, setHasDrafts] = useState(false);

  useEffect(() => {
    getDb()
      .then(countDrafts)
      .then(
        (count) => setHasDrafts(count > 0),
        () => {}, // Only a notice; exporting reports database problems itself.
      );
  }, []);

  async function submit() {
    setError(null);
    const weak = checkPassphrase(passphrase);
    if (weak) {
      setPassError(weak);
      return;
    }
    if (passphrase !== confirmation) {
      setPassError("The passphrases don't match. Enter them again.");
      setPassphrase('');
      setConfirmation('');
      return;
    }
    setPassError(null);
    setProgress(0);
    try {
      const fileText = await exportBackup(await getDb(), passphrase, {
        onProgress: (p) => setProgress(p),
      });
      setProgress(null);
      await shareBackupFile(fileText);
      await markBackupExported();
      router.back();
    } catch (e) {
      setError(e instanceof BackupError || e instanceof Error ? e.message : String(e));
    } finally {
      setProgress(null);
    }
  }

  const busy = progress !== null;
  return (
    <Screen>
      <Body>
        The backup file holds your Samizdat ID, including its private key, encrypted with a
        passphrase you choose. Keep the file somewhere safe off this device.
      </Body>
      <Card>
        <Body>
          Write the passphrase down. If you forget it, the backup can&apos;t be opened, and nobody
          can recover it.
        </Body>
      </Card>
      {hasDrafts ? (
        <Card>
          <Body>
            Set drafts aren&apos;t in the backup. To keep a set safe, release it and save its set
            file somewhere else too.
          </Body>
        </Card>
      ) : null}
      <Field
        label={`Passphrase (at least ${MIN_PASSPHRASE_LENGTH} characters)`}
        value={passphrase}
        onChangeText={(text) => {
          setPassphrase(text);
          setPassError(null);
        }}
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        textContentType="newPassword"
        editable={!busy}
      />
      <Field
        label="Confirm passphrase"
        value={confirmation}
        onChangeText={(text) => {
          setConfirmation(text);
          setPassError(null);
        }}
        error={passError}
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        textContentType="newPassword"
        editable={!busy}
        onSubmitEditing={submit}
      />
      <ErrorText>{error}</ErrorText>
      {busy ? <Body muted>Encrypting… {Math.round((progress ?? 0) * 100)}%</Body> : null}
      <Button title="Export backup" onPress={submit} busy={busy} />
    </Screen>
  );
}
