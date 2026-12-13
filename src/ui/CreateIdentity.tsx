import { useState } from 'react';

import { DISPLAY_NAME_MAX, validateDisplayName } from '@/identity/displayName';
import { useIdentityStore } from '@/identity/store';

import { Body, Button, ErrorText, Field, Screen, Title } from './kit';

export function CreateIdentity() {
  const create = useIdentityStore((s) => s.create);
  const [name, setName] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    const result = validateDisplayName(name);
    if (!result.ok) {
      setNameError(result.error);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      // On success the root layout switches to the primary navigation.
      await create(result.value);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Title>Create your Samizdat ID</Title>
      <Body muted>
        Pick the name other players will see. Names don&apos;t have to be unique: your ID&apos;s
        fingerprint tells you apart. You can change the name later.
      </Body>
      <Field
        label="Display name"
        value={name}
        onChangeText={(text) => {
          setName(text);
          if (nameError) setNameError(null);
        }}
        error={nameError}
        autoFocus
        autoCapitalize="words"
        autoCorrect={false}
        maxLength={DISPLAY_NAME_MAX * 4}
        returnKeyType="done"
        onSubmitEditing={submit}
      />
      <ErrorText>{error}</ErrorText>
      <Button title="Create ID" onPress={submit} busy={busy} />
    </Screen>
  );
}
