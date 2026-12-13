import { useLocalSearchParams, useRouter } from 'expo-router';

import { envelopeToText } from '@/duel/envelope';
import { getEntry } from '@/ledger/repository';
import { useLedgerStore } from '@/ledger/store';

import { useLibraryData } from '../library/useLibraryData';
import { Body, Button, ErrorText, Screen, Title } from '../kit';
import { QrCode } from './QrCode';

/** A confirmed loss's countersignature, from its ledger entry, for the winner to scan. */
export function CountersignScreen() {
  const router = useRouter();
  const { seq } = useLocalSearchParams<{ seq: string }>();
  const revision = useLedgerStore((s) => s.revision);
  const state = useLibraryData((db) => getEntry(db, Number(seq)), [seq, revision]);

  if (state.status === 'loading') return <Screen>{null}</Screen>;
  if (state.status === 'error') {
    return (
      <Screen>
        <ErrorText>{state.error}</ErrorText>
      </Screen>
    );
  }
  const body = state.data?.body;
  if (!body?.countersign || body.outcome !== 'loss' || body.status !== 'confirmed') {
    return (
      <Screen>
        <Body muted>This entry has no countersignature to show.</Body>
      </Screen>
    );
  }
  return (
    <Screen>
      <Title>Have {body.opponent.name} scan this</Title>
      <Body muted>
        Your loss is recorded. Scanning this lets {body.opponent.name} record their win as
        confirmed. You can show it again from this entry in your Ledger.
      </Body>
      <QrCode value={envelopeToText(body.countersign)} label="Your countersignature code" />
      <Button title="Done" onPress={() => router.back()} />
    </Screen>
  );
}
