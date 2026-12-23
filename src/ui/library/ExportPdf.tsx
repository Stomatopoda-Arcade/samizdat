import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { shareReleaseFile } from '@/builder/share';
import { drawInstalledSet, findUnprintable } from '@/print/installed';
import type { PaperSize } from '@/print/style';
import { shortHash } from '@/sets/hash';
import { getSetStorage } from '@/sets/library';
import { getInstalledSet } from '@/sets/repository';

import { Body, Button, Card, ErrorText, Screen, Title } from '../kit';
import { Chip, ChipRow, Detail, SectionHeading } from './parts';
import { useLibraryData } from './useLibraryData';

const PAPER: { size: PaperSize; label: string }[] = [
  { size: 'a4', label: 'A4' },
  { size: 'letter', label: 'US Letter' },
];

/** Lets the busy state appear before drawing, which blocks the screen while it runs. */
const paint = () => new Promise((resolve) => setTimeout(resolve, 50));

/** Makes the PDF print sheet of an installed set and shares it. */
export function ExportPdf() {
  const { setId } = useLocalSearchParams<{ setId: string }>();
  const state = useLibraryData((db) => getInstalledSet(db, setId), [setId]);
  const [paper, setPaper] = useState<PaperSize>('a4');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** The version checked, and what the PDF can't show of it. */
  const [checked, setChecked] = useState<{ hash: string; warnings: string[] } | null>(null);

  if (state.status === 'loading') return <Screen>{null}</Screen>;
  if (state.status === 'error') {
    return (
      <Screen>
        <ErrorText>{state.error}</ErrorText>
      </Screen>
    );
  }
  const set = state.data;
  if (!set) {
    return (
      <Screen>
        <Body muted>This set is not installed.</Body>
      </Screen>
    );
  }
  const warnings = checked?.hash === set.contentHash ? checked.warnings : null;

  async function exportPdf() {
    if (!set) return;
    setBusy(true);
    setError(null);
    try {
      await paint();
      if (!warnings) {
        const found = await findUnprintable(set);
        setChecked({ hash: set.contentHash, warnings: found });
        // Shown first; pressing the button again exports anyway.
        if (found.length > 0) return;
      }
      const pdf = await drawInstalledSet(getSetStorage(), set, paper);
      await shareReleaseFile(pdf, set.name, set.version, 'pdf');
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Card>
        <Title>{set.name}</Title>
        <Detail label="Version" value={set.version} />
        <Detail label="Content hash" value={shortHash(set.contentHash)} mono />
      </Card>
      <Body muted>
        A PDF of every card&apos;s full text, then the cards at playing-card size to cut out. A
        large set can take a minute.
      </Body>
      <SectionHeading>Paper size</SectionHeading>
      <ChipRow>
        {PAPER.map(({ size, label }) => (
          <Chip key={size} label={label} selected={paper === size} onPress={() => setPaper(size)} />
        ))}
      </ChipRow>
      {warnings && warnings.length > 0 ? (
        <Card>
          <SectionHeading>Some characters can&apos;t be printed</SectionHeading>
          <Body>These appear as empty boxes in the PDF:</Body>
          {warnings.map((warning) => (
            <Body key={warning}>⚠ {warning}</Body>
          ))}
        </Card>
      ) : null}
      <Button
        title={warnings && warnings.length > 0 ? 'Export anyway' : 'Export and share PDF'}
        onPress={() => void exportPdf()}
        busy={busy}
      />
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}
