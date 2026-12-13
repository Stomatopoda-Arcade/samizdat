import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { fingerprint } from '@/crypto/fingerprint';
import { resolveRefs } from '@/decks/resolve';
import { SLOT_IDS } from '@/decks/slots';
import { formatDuelId } from '@/duel/handshake';
import { entryDeck, type EntryBody } from '@/ledger/entry';
import { getEntry } from '@/ledger/repository';

import { slotLabel } from '../decks/labels';
import { Body, Button, Card, ErrorText, FingerprintText, Screen, Title, useColors } from '../kit';
import { Detail, SectionHeading } from '../library/parts';
import { Spacing } from '../theme';
import { formatDate, outcomeLabel } from './labels';
import { useLedgerData } from './useLedgerData';

export function LedgerEntryScreen() {
  const router = useRouter();
  const { seq } = useLocalSearchParams<{ seq: string }>();
  const state = useLedgerData(
    async (db) => {
      const entry = await getEntry(db, Number(seq));
      if (!entry) return null;
      const names = await resolveRefs(db, [...entry.body.decks.mine, ...entry.body.decks.theirs]);
      return { entry, names: new Map([...names].map(([ref, card]) => [ref, card.card.name])) };
    },
    [seq],
  );

  if (state.status === 'loading') return <Screen>{null}</Screen>;
  if (state.status === 'error') {
    return (
      <Screen>
        <ErrorText>{state.error}</ErrorText>
      </Screen>
    );
  }
  if (!state.data) {
    return (
      <Screen>
        <Body muted>This entry can&apos;t be read. Run the ledger check to see why.</Body>
      </Screen>
    );
  }
  const { body } = state.data.entry;
  const { names } = state.data;

  return (
    <Screen>
      <Title>{outcomeLabel(body.outcome, body.status)}</Title>
      <Card>
        <Detail label="Recorded" value={formatDate(body.recordedAt)} />
        <Detail label="Opponent" value={body.opponent.name} />
        <Body muted>Opponent&apos;s fingerprint</Body>
        <FingerprintText value={fingerprint(body.opponent.pk)} />
        <Detail label="Duel id" value={formatDuelId(body.duelId)} mono />
        <Detail label="Entry" value={`#${body.seq} · free play`} />
      </Card>
      {body.status === 'unconfirmed' ? (
        <Body muted>
          Unconfirmed: this entry carries only your own signature, so it doesn&apos;t count as a win
          or a loss.
        </Body>
      ) : null}
      {body.outcome === 'loss' && body.status === 'confirmed' ? (
        <Button
          title="Show countersignature"
          variant="secondary"
          onPress={() =>
            router.push({
              pathname: '/ledger/countersign/[seq]',
              params: { seq: String(body.seq) },
            })
          }
        />
      ) : null}
      <DeckList title="Your deck" body={body} side="mine" names={names} />
      <DeckList title={`${body.opponent.name}'s deck`} body={body} side="theirs" names={names} />
    </Screen>
  );
}

function DeckList({
  title,
  body,
  side,
  names,
}: {
  title: string;
  body: EntryBody;
  side: 'mine' | 'theirs';
  names: Map<string, string>;
}) {
  const colors = useColors();
  const deck = entryDeck(body.decks[side], body.sets[side]);
  return (
    <View style={styles.deck}>
      <SectionHeading>{title}</SectionHeading>
      <Body muted>{deck.sets.map((s) => `${s.id} ${s.version}`).join(', ')}</Body>
      {SLOT_IDS.map((id) => {
        const ref = deck.slots[id] ?? '';
        const name = names.get(ref);
        return (
          <View key={id} style={styles.slot}>
            <Text style={[styles.slotLabel, { color: colors.textSecondary }]}>{slotLabel(id)}</Text>
            <Text selectable style={{ color: name ? colors.text : colors.textSecondary }}>
              {name ?? `${ref} (not installed)`}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  deck: { gap: Spacing.two },
  slot: { gap: 2 },
  slotLabel: { fontSize: 13, fontWeight: '600' },
});
