import { useRouter } from 'expo-router';

import { envelopeToText } from '@/duel/envelope';
import { useDuelStore } from '@/duel/store';

import { Body, Button, Screen, Title } from '../kit';
import { QrCode } from './QrCode';

/** The joiner's accept code: shown after joining, and again on request until the duel ends. */
export function DuelCode() {
  const router = useRouter();
  const duel = useDuelStore((s) => s.duel);
  if (!duel || duel.state === 'hosting' || duel.role !== 'joiner') {
    return (
      <Screen>
        <Body muted>There is no duel code to show.</Body>
      </Screen>
    );
  }
  return (
    <Screen>
      <Title>Have {duel.opponent.displayName} scan this</Title>
      <Body muted>
        The duel has started on your phone. It starts on theirs once they scan this code.
      </Body>
      <QrCode value={envelopeToText(duel.accept)} label="Your duel accept code" />
      <Button title="Go to the duel" onPress={() => router.back()} />
    </Screen>
  );
}
