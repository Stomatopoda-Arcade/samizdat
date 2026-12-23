import { useRouter } from 'expo-router';
import { useState } from 'react';

import { newContent, newUniverse, type DraftUniverse } from '@/builder/draft';
import { buildDraft, insertDraft, listDrafts } from '@/builder/repository';
import { useBuilderStore } from '@/builder/store';
import { getDb, type Db } from '@/db';
import { useIdentityStore } from '@/identity/store';
import { listUniverses } from '@/sets/repository';
import { LIMITS } from '@/sets/schema';

import { Body, Button, ErrorText, Field, Screen } from '../kit';
import { Chip, ChipRow, SectionHeading } from '../library/parts';
import { useLibraryData } from '../library/useLibraryData';

/** The universes of installed sets, then those only drafts use. */
async function knownUniverses(db: Db): Promise<DraftUniverse[]> {
  const known = new Map<string, DraftUniverse>();
  for (const { id, name, description } of await listUniverses(db)) {
    known.set(id, { id, name, description: description ?? '' });
  }
  for (const { content } of await listDrafts(db)) {
    if (!known.has(content.universe.id)) known.set(content.universe.id, content.universe);
  }
  return [...known.values()];
}

export function NewDraft() {
  const router = useRouter();
  const author = useIdentityStore((s) => s.identity?.displayName ?? '');
  const universes = useLibraryData(knownUniverses, []);
  const [name, setName] = useState('');
  const [chosen, setChosen] = useState<DraftUniverse | null>(null);
  const [universeName, setUniverseName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function start() {
    if (!name.trim() || (!chosen && !universeName.trim())) {
      setError('Name the set and its universe. You can change both later.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const content = newContent(name, chosen ?? newUniverse(universeName), author);
      const draft = await insertDraft(await getDb(), buildDraft(content));
      useBuilderStore.getState().bump();
      router.replace({ pathname: '/drafts/[draftId]', params: { draftId: draft.id } });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  }

  const known = universes.status === 'ready' ? universes.data : [];
  return (
    <Screen>
      <Field label="Set name" value={name} onChangeText={setName} maxLength={LIMITS.nameLength} />
      <SectionHeading>Universe</SectionHeading>
      <Body muted>The world the set takes place in. Several sets can share one.</Body>
      {known.length > 0 ? (
        <ChipRow>
          <Chip label="New universe" selected={!chosen} onPress={() => setChosen(null)} />
          {known.map((u) => (
            <Chip
              key={u.id}
              label={u.name.trim() || 'Unnamed universe'}
              selected={chosen?.id === u.id}
              onPress={() => setChosen(u)}
            />
          ))}
        </ChipRow>
      ) : null}
      {chosen ? null : (
        <Field
          label="Universe name"
          value={universeName}
          onChangeText={setUniverseName}
          maxLength={LIMITS.nameLength}
        />
      )}
      <ErrorText>{error}</ErrorText>
      <Button title="Start set" onPress={start} busy={busy} />
    </Screen>
  );
}
