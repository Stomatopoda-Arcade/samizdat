import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';

import { canContinueSet, startNewRelease, startNewSet } from '@/builder/copy';
import type { Draft } from '@/builder/draft';
import { getDraftForSet } from '@/builder/repository';
import { getDraftStorage } from '@/builder/storage';
import { useBuilderStore } from '@/builder/store';
import { getDb } from '@/db';
import { useIdentityStore } from '@/identity/store';
import { getSetStorage } from '@/sets/library';
import { getInstalledSet } from '@/sets/repository';
import { LIMITS } from '@/sets/schema';

import { Body, Button, Card, ErrorText, Field, Screen } from '../kit';
import { SectionHeading } from '../library/parts';
import { useLibraryData } from '../library/useLibraryData';

/** Starts a draft from an installed set: its next release, or a separate set. */
export function CopySet() {
  const router = useRouter();
  const { setId } = useLocalSearchParams<{ setId: string }>();
  const author = useIdentityStore((s) => s.identity?.displayName ?? '');
  const revision = useBuilderStore((s) => s.revision);
  const state = useLibraryData(
    async (db) => ({
      set: await getInstalledSet(db, setId),
      existing: await getDraftForSet(db, setId),
    }),
    [setId, revision],
  );
  const [typedName, setName] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (state.status === 'loading') return <Screen>{null}</Screen>;
  if (state.status === 'error') {
    return (
      <Screen>
        <ErrorText>{state.error}</ErrorText>
      </Screen>
    );
  }
  const { set, existing } = state.data;
  if (!set) {
    return (
      <Screen>
        <Body muted>This set is not installed.</Body>
      </Screen>
    );
  }
  const name = typedName ?? set.name;

  async function start(create: () => Promise<Draft>) {
    setBusy(true);
    setError(null);
    try {
      // The draft being opened may have edits that aren't saved yet.
      await useBuilderStore.getState().flush();
      const draft = await create();
      useBuilderStore.getState().bump();
      router.replace({ pathname: '/drafts/[draftId]', params: { draftId: draft.id } });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  }
  const storages = () => ({ sets: getSetStorage(), drafts: getDraftStorage() });

  return (
    <Screen>
      <Body muted>
        {set.name} stays as it is in your Library until you release a new version of it.
      </Body>
      {canContinueSet(setId) ? (
        <Card>
          <SectionHeading>New release</SectionHeading>
          <Body>
            For a set you wrote. Your next version replaces {set.name} {set.version} for every
            player who imports it.
          </Body>
          <Button
            title={existing ? 'Open your draft' : 'Start a new release'}
            onPress={() => start(async () => startNewRelease(await getDb(), storages(), setId))}
            disabled={busy}
          />
        </Card>
      ) : null}
      <Card>
        <SectionHeading>New set</SectionHeading>
        <Body>
          A separate set that starts with the same cards. The original authors stay listed, and you
          are added.
          {set.manifest.license ? ` Its license is ${set.manifest.license}.` : ''} Make sure the
          authors are happy for you to share your version.
        </Body>
        <Field
          label="New set's name"
          value={name}
          onChangeText={setName}
          maxLength={LIMITS.nameLength}
        />
        <Button
          title="Start a new set"
          variant="secondary"
          onPress={() =>
            start(async () => startNewSet(await getDb(), storages(), setId, name, author))
          }
          disabled={busy || !name.trim()}
        />
      </Card>
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}
