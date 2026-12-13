import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback } from 'react';

import { cancelHostingDuel, refreshDuel } from '@/duel/actions';
import { envelopeToText } from '@/duel/envelope';
import { useDuelStore } from '@/duel/store';

import { Body, Button, Card, ErrorText, Screen, Title } from '../kit';
import { DuelSession } from './DuelSession';
import { QrCode } from './QrCode';
import { useAction } from './useAction';

export function DuelHome() {
  const status = useDuelStore((s) => s.status);
  const duel = useDuelStore((s) => s.duel);
  const loadError = useDuelStore((s) => s.error);

  // Reload on focus: a backup restore elsewhere may have ended the duel.
  useFocusEffect(
    useCallback(() => {
      refreshDuel();
    }, []),
  );

  if (status === 'loading') return <Screen>{null}</Screen>;
  if (status === 'error') {
    return (
      <Screen>
        <ErrorText>{loadError}</ErrorText>
      </Screen>
    );
  }
  if (!duel) return <IdleDuel />;
  if (duel.state === 'hosting') return <Hosting offer={envelopeToText(duel.offer)} />;
  return <DuelSession duel={duel} />;
}

function IdleDuel() {
  const router = useRouter();
  const notice = useDuelStore((s) => s.notice);
  return (
    <Screen>
      {notice ? (
        <Card>
          <Body>{notice}</Body>
        </Card>
      ) : null}
      <Title>Start a duel</Title>
      <Body muted>
        One player hosts and shows a code; the other joins by scanning it and shows a code back.
        Each of you picks a complete deck whose cards all come from one set.
      </Body>
      <Button
        title="Host a duel"
        onPress={() => {
          useDuelStore.getState().setNotice(null);
          router.push({ pathname: '/duel/pick', params: { mode: 'host' } });
        }}
      />
      <Button
        title="Join a duel"
        variant="secondary"
        onPress={() => {
          useDuelStore.getState().setNotice(null);
          router.push({ pathname: '/duel/pick', params: { mode: 'join' } });
        }}
      />
      <Body muted>
        Track your Leader&apos;s HP and each suit&apos;s Attack/Defense, with or without a duel.
      </Body>
      <Button title="Counters" variant="secondary" onPress={() => router.push('/duel/counters')} />
    </Screen>
  );
}

function Hosting({ offer }: { offer: string }) {
  const router = useRouter();
  const cancel = useAction(cancelHostingDuel);
  return (
    <Screen>
      <Title>Have your opponent scan this</Title>
      <Body muted>
        They choose Join a duel and scan this code. Then scan the code they show you.
      </Body>
      <QrCode value={offer} label="Your duel offer code" />
      <Button
        title="Scan their code"
        onPress={() => router.push({ pathname: '/duel/scan', params: { purpose: 'accept' } })}
      />
      <Button title="Cancel" variant="secondary" onPress={cancel.run} busy={cancel.busy} />
      <ErrorText>{cancel.error}</ErrorText>
    </Screen>
  );
}
