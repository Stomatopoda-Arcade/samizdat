import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback } from 'react';

import { joinWithOffer, scanAccept, scanTheirCountersign, scanTheirResult } from '@/duel/actions';

import { Body, Screen } from '../kit';
import { Scanner } from './Scanner';

type Purpose = 'offer' | 'accept' | 'result' | 'countersign';

const COPY: Record<Purpose, { title: string; prompt: string }> = {
  offer: { title: 'Scan their offer', prompt: "Scan the code on the host's screen." },
  accept: { title: 'Scan their code', prompt: 'Scan the code your opponent shows after joining.' },
  result: { title: 'Scan their result', prompt: "Scan the winner's result code." },
  countersign: {
    title: 'Scan their countersignature',
    prompt: 'Scan the countersignature your opponent shows after confirming their loss.',
  },
};

/** Scans one duel code and runs the step it belongs to; bad codes keep the camera scanning. */
export function DuelScan() {
  const router = useRouter();
  const { purpose, deck } = useLocalSearchParams<{ purpose: Purpose; deck?: string }>();
  const copy = COPY[purpose] ?? COPY.offer;

  const onScan = useCallback(
    async (text: string) => {
      switch (purpose) {
        case 'offer':
          if (!deck) throw new Error('Choose a deck first.');
          await joinWithOffer(deck, text);
          router.replace('/duel/code');
          return;
        case 'accept':
          await scanAccept(text);
          break;
        case 'result':
          await scanTheirResult(text);
          break;
        case 'countersign':
          await scanTheirCountersign(text);
          break;
      }
      router.back();
    },
    [purpose, deck, router],
  );

  return (
    <Screen>
      <Stack.Screen options={{ title: copy.title }} />
      <Body muted>{copy.prompt}</Body>
      <Scanner onScan={onScan} />
    </Screen>
  );
}
