import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { getDb } from '@/db';
import { UnsafeArchiveError } from '@/sets/archive';
import { needsReplaceConfirmation, type InstallDecision } from '@/sets/decision';
import { pickSetFile } from '@/sets/files';
import { shortHash } from '@/sets/hash';
import { countsBySuit, prepareSetImport, type PreparedSetImport } from '@/sets/importer';
import { installPreparedSet } from '@/sets/library';
import { SUITS } from '@/sets/schema';
import {
  formatIssue,
  NotASetError,
  SetValidationError,
  UnsupportedSetFormatError,
  type SetIssue,
} from '@/sets/validate';

import { SUIT_LABEL, SUIT_SYMBOL } from '../card/suits';
import { confirm } from '../confirm';
import { Body, Button, Card, ErrorText, Screen, Title } from '../kit';
import { Detail, SectionHeading } from './parts';

type Failure = { message: string; issues: readonly SetIssue[] };

function failureOf(e: unknown): Failure {
  if (e instanceof SetValidationError) {
    return {
      message: `This set can't be installed. Fix ${e.issues.length === 1 ? 'this problem' : `these ${e.issues.length} problems`} and try again:`,
      issues: e.issues,
    };
  }
  if (
    e instanceof NotASetError ||
    e instanceof UnsupportedSetFormatError ||
    e instanceof UnsafeArchiveError
  ) {
    return { message: e.message, issues: [] };
  }
  return { message: `Import failed: ${e instanceof Error ? e.message : String(e)}`, issues: [] };
}

function decisionText(d: InstallDecision, p: PreparedSetImport): string {
  const installed = p.installed;
  switch (d) {
    case 'new':
      return 'This set is not installed yet.';
    case 'identical':
      return 'This set is already installed with exactly this content. Nothing to do.';
    case 'upgrade':
      return `Upgrades the installed version ${installed?.version} to ${p.set.manifest.version}.`;
    case 'downgrade':
      return `Version ${installed?.version} is installed. This file is an older version, ${p.set.manifest.version}; installing it replaces the newer one.`;
    case 'different-content':
      return `Version ${installed?.version} is already installed, but this file's contents differ (content hash ${shortHash(p.set.contentHash)} instead of ${shortHash(installed?.contentHash ?? '')}). Installing it replaces the installed copy.`;
  }
}

const INSTALL_LABEL: Record<InstallDecision, string> = {
  new: 'Install',
  identical: 'Install',
  upgrade: 'Upgrade',
  downgrade: 'Replace with older version',
  'different-content': 'Replace installed copy',
};

export function ImportSet() {
  const router = useRouter();
  const [prepared, setPrepared] = useState<PreparedSetImport | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [busy, setBusy] = useState(false);

  async function choose() {
    setFailure(null);
    setPrepared(null);
    setBusy(true);
    try {
      const bytes = await pickSetFile();
      if (!bytes) return;
      setPrepared(await prepareSetImport(await getDb(), bytes));
    } catch (e) {
      setFailure(failureOf(e));
    } finally {
      setBusy(false);
    }
  }

  async function install() {
    if (!prepared) return;
    if (needsReplaceConfirmation(prepared.decision)) {
      const ok = await confirm(
        prepared.decision === 'downgrade' ? 'Install an older version?' : 'Contents differ',
        decisionText(prepared.decision, prepared),
        'Replace',
        true,
      );
      if (!ok) return;
    }
    setBusy(true);
    setFailure(null);
    try {
      await installPreparedSet(prepared);
      router.replace({ pathname: '/set/[id]', params: { id: prepared.set.manifest.id } });
    } catch (e) {
      setFailure(failureOf(e));
      setBusy(false);
    }
  }

  const manifest = prepared?.set.manifest;
  const counts = prepared ? countsBySuit(prepared.set) : null;

  return (
    <Screen>
      <Body muted>
        Choose a set .zip file from this device. It is checked completely before anything is
        installed.
      </Body>
      <Button
        title={prepared || failure ? 'Choose a different file' : 'Choose a set file'}
        variant={prepared ? 'secondary' : 'primary'}
        onPress={choose}
        busy={busy && !prepared}
        disabled={busy}
      />

      {failure ? (
        <View accessibilityRole="alert" style={{ gap: 8 }}>
          <ErrorText>{failure.message}</ErrorText>
          {failure.issues.map((issue, i) => (
            <Body key={i}>• {formatIssue(issue)}</Body>
          ))}
        </View>
      ) : null}

      {prepared && manifest && counts ? (
        <>
          <Card>
            <Title>{manifest.name}</Title>
            <Detail label="Version" value={manifest.version} />
            <Detail label="Universe" value={manifest.universe.name} />
            {manifest.authors && manifest.authors.length > 0 ? (
              <Detail label="By" value={manifest.authors.join(', ')} />
            ) : null}
            <Detail label="Content hash" value={shortHash(prepared.set.contentHash)} mono />
            <SectionHeading>Cards per suit</SectionHeading>
            {SUITS.map((s) => (
              <Body key={s}>
                {SUIT_SYMBOL[s]} {SUIT_LABEL[s]}: {counts[s].characters} Characters,{' '}
                {counts[s].aces} {counts[s].aces === 1 ? 'Ace' : 'Aces'}
              </Body>
            ))}
          </Card>
          <Body>{decisionText(prepared.decision, prepared)}</Body>
          {prepared.decision === 'identical' ? (
            <Button title="Done" variant="secondary" onPress={() => router.back()} />
          ) : (
            <Button
              title={INSTALL_LABEL[prepared.decision]}
              variant={needsReplaceConfirmation(prepared.decision) ? 'danger' : 'primary'}
              onPress={install}
              busy={busy}
            />
          )}
        </>
      ) : null}
    </Screen>
  );
}
