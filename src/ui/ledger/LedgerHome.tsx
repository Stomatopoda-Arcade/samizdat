import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { fingerprint } from '@/crypto/fingerprint';
import { getDb } from '@/db';
import { useIdentityStore } from '@/identity/store';
import { getTotals, listEntries } from '@/ledger/repository';
import { useLedgerStore } from '@/ledger/store';
import { verifyLedger, type LedgerCheck } from '@/ledger/verify';

import { Body, Button, Card, ErrorText, Screen, useColors } from '../kit';
import { ListRow, plural } from '../library/parts';
import { Spacing } from '../theme';
import { formatDate, outcomeLabel } from './labels';
import { useLedgerData } from './useLedgerData';

export function LedgerHome() {
  const router = useRouter();
  const colors = useColors();
  const identity = useIdentityStore((s) => s.identity);
  const [check, setCheck] = useState<LedgerCheck | null>(null);
  const [checking, setChecking] = useState(false);
  const [checkError, setCheckError] = useState<string | null>(null);
  const state = useLedgerData(
    async (db) => ({ totals: await getTotals(db), entries: await listEntries(db) }),
    [],
  );

  // A backup restore elsewhere replaces the ledger: reload, and drop a stale check result.
  useFocusEffect(
    useCallback(() => {
      useLedgerStore.getState().bump();
      setCheck(null);
    }, []),
  );

  async function runCheck() {
    if (!identity) return;
    setChecking(true);
    setCheckError(null);
    try {
      setCheck(await verifyLedger(await getDb(), identity.publicKey));
    } catch (e) {
      setCheckError(e instanceof Error ? e.message : String(e));
    } finally {
      setChecking(false);
    }
  }

  if (state.status === 'loading') return <Screen>{null}</Screen>;
  if (state.status === 'error') {
    return (
      <Screen>
        <ErrorText>{state.error}</ErrorText>
      </Screen>
    );
  }
  const { totals, entries } = state.data;

  return (
    <Screen>
      <View style={styles.totals}>
        <Total label="Wins" value={totals.wins} />
        <Total label="Losses" value={totals.losses} />
        <Total label="Unconfirmed" value={totals.unconfirmed} />
      </View>
      <Body muted>Free play. Wins and losses count only duels both players signed.</Body>

      <Button title="Verify ledger" variant="secondary" onPress={runCheck} busy={checking} />
      <ErrorText>{checkError}</ErrorText>
      {check ? (
        <Card>
          {check.ok ? (
            <Body>
              ✓ Your ledger is intact: {plural(check.checked, 'entry', 'entries')} checked.
            </Body>
          ) : (
            <Text accessibilityRole="alert" style={[styles.failure, { color: colors.danger }]}>
              ⚠ Entry #{check.seq} failed the check. {check.message}
              {check.checked > 0
                ? ` The ${plural(check.checked, 'entry', 'entries')} before it passed.`
                : ''}
            </Text>
          )}
        </Card>
      ) : null}

      {entries.length === 0 ? (
        <Body muted>No duels yet. Settled duels are recorded here.</Body>
      ) : (
        entries.map((entry) => (
          <ListRow
            key={entry.seq}
            title={`${outcomeLabel(entry.outcome, entry.status)} vs ${entry.opponentName}`}
            detail={`${formatDate(entry.recordedAt)} · ${fingerprint(entry.opponentPublicKey)}`}
            onPress={() =>
              router.push({ pathname: '/ledger/[seq]', params: { seq: String(entry.seq) } })
            }
          />
        ))
      )}
    </Screen>
  );
}

function Total({ label, value }: { label: string; value: number }) {
  const colors = useColors();
  return (
    <View
      accessible
      accessibilityLabel={`${label}: ${value}`}
      style={[styles.total, { backgroundColor: colors.backgroundElement }]}
    >
      <Text style={[styles.totalValue, { color: colors.text }]}>{value}</Text>
      <Text style={[styles.totalLabel, { color: colors.textSecondary }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  totals: { flexDirection: 'row', gap: Spacing.two },
  total: { flex: 1, borderRadius: 12, padding: Spacing.three, alignItems: 'center' },
  totalValue: { fontSize: 32, fontWeight: '800' },
  totalLabel: { fontSize: 14, fontWeight: '600' },
  failure: { fontSize: 16, lineHeight: 22 },
});
