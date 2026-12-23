import { useRouter } from 'expo-router';
import { useState } from 'react';

import { checkDraft, type Problem } from '@/builder/check';
import { draftCards, type Draft } from '@/builder/draft';
import {
  commitRelease,
  getLatestRelease,
  packInstalled,
  prepareRelease,
  suggestVersion,
  versionProblem,
} from '@/builder/release';
import { shareReleaseFile } from '@/builder/share';
import { getDraftStorage } from '@/builder/storage';
import { useBuilderStore } from '@/builder/store';
import { getDb } from '@/db';
import { getSetStorage, useLibraryStore } from '@/sets/library';
import { getInstalledSet } from '@/sets/repository';
import { LIMITS, SUITS } from '@/sets/schema';

import { SUIT_LABEL, SUIT_SYMBOL } from '../card/suits';
import { confirm } from '../confirm';
import { Body, Button, Card, ErrorText, Field, Screen, Title } from '../kit';
import { Detail, plural, SectionHeading } from '../library/parts';
import { useLibraryData } from '../library/useLibraryData';
import { ProblemList } from './DraftHome';
import { DraftUnavailable, SaveStatus } from './parts';
import { useDraft } from './useDraft';

const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** Lets the busy state appear before packing, which blocks the screen while it runs. */
const paint = () => new Promise((resolve) => setTimeout(resolve, 50));

export function ReleaseDraft() {
  const { draft, problem } = useDraft();
  if (!draft) return <DraftUnavailable problem={problem} />;
  return <Release draft={draft} />;
}

function Release({ draft }: { draft: Draft }) {
  const router = useRouter();
  const { content, releasedVersion, releasedHash } = draft;
  const state = useLibraryData(
    async (db) => ({
      installedVersion: (await getInstalledSet(db, content.setId))?.version ?? null,
      latest: await getLatestRelease(db, draft),
    }),
    [draft.id, releasedHash],
  );
  const [typedVersion, setVersion] = useState<string | null>(null);
  const [busy, setBusy] = useState<'release' | 'share' | null>(null);
  const [failure, setFailure] = useState<{ error: string; problems: Problem[] } | null>(null);
  const [done, setDone] = useState<string | null>(null);

  if (state.status === 'loading') return <Screen>{null}</Screen>;
  if (state.status === 'error') {
    return (
      <Screen>
        <ErrorText>{state.error}</ErrorText>
      </Screen>
    );
  }
  const { installedVersion, latest } = state.data;
  const version = typedVersion ?? suggestVersion(releasedVersion, installedVersion);
  const wrongVersion = versionProblem(version, releasedVersion, installedVersion);
  const problems = checkDraft(content);
  const cards = draftCards(content);

  async function run(kind: 'release' | 'share', task: () => Promise<void>) {
    setBusy(kind);
    setFailure(null);
    setDone(null);
    try {
      await paint();
      await task();
    } catch (e) {
      setFailure({ error: message(e), problems: [] });
    } finally {
      setBusy(null);
    }
  }

  const release = () =>
    run('release', async () => {
      const store = useBuilderStore.getState();
      if (!(await store.flush())) return; // SaveStatus says why.
      const db = await getDb();
      const saved = useBuilderStore.getState().draft!;
      const result = await prepareRelease(db, getDraftStorage(), saved, version);
      if (!result.ok) {
        setFailure(result);
        return;
      }
      const { decksLosingCards, zip } = result.release;
      if (decksLosingCards > 0) {
        const decks = plural(decksLosingCards, 'deck');
        const ok = await confirm(
          'Decks will lose cards',
          `${decks} on this device ${decksLosingCards === 1 ? 'uses' : 'use'} cards that this ` +
            "version doesn't include. They will show as missing.",
          'Release',
          true,
        );
        if (!ok) return;
      }
      await commitRelease(db, getSetStorage(), result.release);
      await store.reload();
      useLibraryStore.getState().bump();
      store.bump();
      setVersion(null);
      setDone(`Version ${version} is released and installed in your Library.`);
      await shareReleaseFile(zip, saved.content.name, version, 'zip');
    });

  const shareAgain = () =>
    run('share', async () => {
      if (!latest) return;
      const zip = await packInstalled(getSetStorage(), latest);
      await shareReleaseFile(zip, latest.name, latest.version, 'zip');
    });

  return (
    <Screen>
      <SaveStatus />
      <Card>
        <Title>{content.name.trim() || 'Unnamed set'}</Title>
        <Detail label="Universe" value={content.universe.name.trim() || 'Unnamed'} />
        <Detail label="By" value={content.authors.join(', ') || 'No author names'} />
        {content.license.trim() ? <Detail label="License" value={content.license} /> : null}
        <SectionHeading>Cards per suit</SectionHeading>
        {SUITS.map((suit) => {
          const inSuit = cards.filter((c) => c.suit === suit);
          const aces = inSuit.filter((c) => c.kind === 'ace').length;
          return (
            <Body key={suit}>
              {SUIT_SYMBOL[suit]} {SUIT_LABEL[suit]}: {plural(inSuit.length - aces, 'Character')},{' '}
              {plural(aces, 'Ace')}
            </Body>
          );
        })}
      </Card>
      <Body muted>
        Everyone who receives the set can see the author names. They are only text: a set file
        doesn&apos;t prove who wrote it.
      </Body>

      {problems.length > 0 ? (
        <>
          <SectionHeading>{plural(problems.length, 'problem')} to fix first</SectionHeading>
          <ProblemList draftId={draft.id} problems={problems} />
        </>
      ) : (
        <>
          <Field
            label="Version"
            value={version}
            onChangeText={setVersion}
            maxLength={LIMITS.versionLength}
            autoCapitalize="none"
            autoCorrect={false}
            error={wrongVersion}
            editable={!busy}
          />
          <Button
            title="Release and share"
            onPress={() => void release()}
            busy={busy === 'release'}
            disabled={busy !== null || wrongVersion !== null}
          />
        </>
      )}
      {done ? <Body>✓ {done}</Body> : null}
      {failure ? (
        <>
          <ErrorText>{failure.error}</ErrorText>
          <ProblemList draftId={draft.id} problems={failure.problems} />
        </>
      ) : null}

      {latest ? (
        <Card>
          <SectionHeading>Latest release: {latest.version}</SectionHeading>
          <Body muted>Without any changes made to the draft since.</Body>
          <Button
            title="Share set file"
            variant="secondary"
            onPress={() => void shareAgain()}
            busy={busy === 'share'}
            disabled={busy !== null}
          />
          <Button
            title="Export PDF"
            variant="secondary"
            onPress={() =>
              router.push({ pathname: '/print/[setId]', params: { setId: latest.id } })
            }
            disabled={busy !== null}
          />
        </Card>
      ) : null}
    </Screen>
  );
}
