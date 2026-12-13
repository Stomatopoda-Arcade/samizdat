import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { fingerprint } from '@/crypto/fingerprint';
import {
  abandonActiveDuel,
  confirmMyLoss,
  declareMyWin,
  declineTheirResult,
  recordUnconfirmedOutcome,
} from '@/duel/actions';
import { envelopeToText } from '@/duel/envelope';
import { formatDuelId } from '@/duel/handshake';
import type { StartedDuel } from '@/duel/machine';
import { setForRef, setWarningText, loadDuelView } from '@/duel/view';
import type { Outcome } from '@/ledger/entry';
import { parseCardRef } from '@/sets/schema';

import { confirm } from '../confirm';
import { DeckReference } from '../decks/DeckReference';
import { useDeckData } from '../decks/useDeckData';
import { Body, Button, Card, ErrorText, FingerprintText, Screen, Title, useColors } from '../kit';
import { SectionHeading } from '../library/parts';
import { Spacing } from '../theme';
import { useKeepAwakeWhileFocused } from '../useKeepAwake';
import { QrCode } from './QrCode';
import { useAction } from './useAction';

const KEEP_AWAKE_TAG = 'duel-session';

/** The at-the-table view of an active duel, with its settlement steps. */
export function DuelSession({ duel }: { duel: StartedDuel }) {
  const router = useRouter();
  const colors = useColors();
  const [side, setSide] = useState<'you' | 'opponent'>('opponent');
  useKeepAwakeWhileFocused(KEEP_AWAKE_TAG);

  const duelKey = formatDuelId(duel.duelId);
  const view = useDeckData((db) => loadDuelView(db, duel), [duelKey]);

  const win = useAction(declareMyWin);
  const decline = useAction(declineTheirResult);
  const confirmLoss = useAction(async () => {
    const seq = await confirmMyLoss();
    router.push({ pathname: '/duel/countersign/[seq]', params: { seq: String(seq) } });
  });
  const unconfirmed = useAction(recordUnconfirmedOutcome);
  const abandon = useAction(abandonActiveDuel);
  const error =
    win.error ?? decline.error ?? confirmLoss.error ?? unconfirmed.error ?? abandon.error;
  const name = duel.opponent.displayName;

  async function onWin() {
    if (await confirm('You won?', `${name} will scan your result to confirm it.`, 'I won')) {
      await win.run();
    }
  }

  async function onRecordUnconfirmed(outcome: Outcome) {
    const ok = await confirm(
      `Record an unconfirmed ${outcome}?`,
      `This ends the duel on your phone. Only your own signature is recorded, so it counts as unconfirmed rather than as a ${outcome === 'win' ? 'win' : 'loss'}.`,
      'Record',
    );
    if (ok) await unconfirmed.run(outcome);
  }

  function chooseUnconfirmed() {
    Alert.alert('Record without the other player', 'How did the duel end for you?', [
      { text: 'I won', onPress: () => onRecordUnconfirmed('win') },
      { text: 'I lost', onPress: () => onRecordUnconfirmed('loss') },
      { text: 'Cancel', style: 'cancel' },
    ]);
  }

  async function onAbandon() {
    const ok = await confirm(
      'Abandon this duel?',
      'The duel ends on your phone and nothing is recorded in your ledger.',
      'Abandon',
      true,
    );
    if (ok) await abandon.run();
  }

  const mine = view.status === 'ready' ? view.data.mine : null;
  const theirs = view.status === 'ready' ? view.data.theirs : null;

  return (
    <Screen>
      <Card>
        <Title>vs {name}</Title>
        <Body muted>Opponent&apos;s fingerprint</Body>
        <FingerprintText value={fingerprint(duel.opponent.publicKey)} />
        <Body muted>Duel id</Body>
        <Text selectable style={[styles.mono, { color: colors.text }]}>
          {duelKey}
        </Text>
        <Body muted>Compare the duel id on both phones: it should be the same.</Body>
      </Card>

      <Button
        title="Counters"
        variant={duel.state === 'active' ? 'primary' : 'secondary'}
        onPress={() => router.push('/duel/counters')}
      />

      {duel.state === 'awaiting-countersign' && duel.result ? (
        <Card>
          <Title>You won</Title>
          <Body>Have {name} scan your result, then scan the countersignature they show you.</Body>
          <QrCode value={envelopeToText(duel.result)} label="Your signed result code" />
          <Button
            title="Scan their countersignature"
            onPress={() =>
              router.push({ pathname: '/duel/scan', params: { purpose: 'countersign' } })
            }
          />
          <Button
            title="Record as an unconfirmed win"
            variant="secondary"
            onPress={() => onRecordUnconfirmed('win')}
            busy={unconfirmed.busy}
          />
        </Card>
      ) : null}

      {duel.state === 'confirming' ? (
        <Card>
          <Title>{name} says they won</Title>
          <Body>
            Confirming records a confirmed loss, ends the duel and shows a countersignature for{' '}
            {name} to scan.
          </Body>
          <Button title="Confirm my loss" onPress={confirmLoss.run} busy={confirmLoss.busy} />
          <Button title="Decline" variant="secondary" onPress={decline.run} busy={decline.busy} />
        </Card>
      ) : null}

      <ErrorText>{error}</ErrorText>

      {view.status === 'error' ? <ErrorText>{view.error}</ErrorText> : null}
      {view.status === 'ready' ? (
        <>
          {view.data.comparisons
            .filter((c) => c.match !== 'same')
            .map((c) => (
              <Text key={c.set.id} style={[styles.warning, { color: colors.danger }]}>
                ⚠ {setWarningText(c)}
              </Text>
            ))}
          {view.data.opponentDeckInvalid ? (
            <Text style={[styles.warning, { color: colors.danger }]}>
              ⚠ Your opponent&apos;s deck breaks a deck rule with your installed cards. Free play
              runs on trust: check it at the table.
            </Text>
          ) : null}
        </>
      ) : null}

      <View style={styles.switch} accessibilityRole="tablist">
        {(['you', 'opponent'] as const).map((value) => (
          <Pressable
            key={value}
            accessibilityRole="tab"
            accessibilityState={{ selected: side === value }}
            onPress={() => setSide(value)}
            style={[
              styles.switchItem,
              { backgroundColor: side === value ? colors.accent : colors.backgroundElement },
            ]}
          >
            <Text style={[styles.switchText, { color: side === value ? '#ffffff' : colors.text }]}>
              {value === 'you' ? `You · ${duel.deckName}` : name}
            </Text>
          </Pressable>
        ))}
      </View>

      {side === 'you' && mine ? (
        <DeckReference slots={mine.slots} onPressCard={(ref) => openCard(router, ref)} />
      ) : null}
      {side === 'opponent' && theirs ? (
        <DeckReference
          slots={theirs.slots}
          onPressCard={(ref) => openCard(router, ref)}
          missingText={(ref) => {
            const set = setForRef(duel.theirs, ref);
            return set
              ? `Unavailable: ${ref} needs set ${set.id} ${set.version}`
              : `Unavailable: ${ref}`;
          }}
        />
      ) : null}

      {duel.state === 'active' ? (
        <>
          <SectionHeading>Report the result</SectionHeading>
          <Button title="I won" onPress={onWin} busy={win.busy} />
          <Button
            title="I lost: scan their result"
            variant="secondary"
            onPress={() => router.push({ pathname: '/duel/scan', params: { purpose: 'result' } })}
          />
        </>
      ) : null}

      <SectionHeading>More</SectionHeading>
      {duel.role === 'joiner' ? (
        <Button
          title="Show my duel code again"
          variant="secondary"
          onPress={() => router.push('/duel/code')}
        />
      ) : null}
      <Button
        title="Record without the other player"
        variant="secondary"
        onPress={chooseUnconfirmed}
        busy={unconfirmed.busy}
      />
      <Button title="Abandon duel" variant="danger" onPress={onAbandon} busy={abandon.busy} />
    </Screen>
  );
}

function openCard(router: ReturnType<typeof useRouter>, ref: string) {
  const parsed = parseCardRef(ref);
  if (parsed) router.push({ pathname: '/duel/card/[setId]/[cardId]', params: parsed });
}

const styles = StyleSheet.create({
  mono: { fontFamily: 'monospace', fontSize: 16, letterSpacing: 1 },
  warning: { fontSize: 16, lineHeight: 22 },
  switch: { flexDirection: 'row', gap: Spacing.two },
  switchItem: { flex: 1, borderRadius: 10, padding: Spacing.three, alignItems: 'center' },
  switchText: { fontSize: 16, fontWeight: '600' },
});
