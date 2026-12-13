import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useColors } from '../kit';
import { Spacing } from '../theme';

/** A tappable row with a title, optional detail (text or a node) and a chevron. */
export function ListRow({
  title,
  detail,
  leading,
  onPress,
}: {
  title: string;
  detail?: ReactNode;
  leading?: ReactNode;
  onPress: () => void;
}) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: colors.backgroundElement, opacity: pressed ? 0.7 : 1 },
      ]}
    >
      {leading}
      <View style={styles.rowBody}>
        <Text style={[styles.rowTitle, { color: colors.text }]}>{title}</Text>
        {/* Text details get the row's detail style; other nodes lay themselves out. */}
        {!detail ? null : typeof detail === 'string' ? (
          <Text style={[styles.rowDetail, { color: colors.textSecondary }]}>{detail}</Text>
        ) : (
          detail
        )}
      </View>
      <Text style={[styles.chevron, { color: colors.textSecondary }]}>›</Text>
    </Pressable>
  );
}

/** A selectable filter chip. */
export function Chip({
  label,
  selected,
  onPress,
  accessibilityLabel,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  accessibilityLabel?: string;
}) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[
        styles.chip,
        { backgroundColor: selected ? colors.accent : colors.backgroundElement },
      ]}
    >
      <Text style={[styles.chipText, { color: selected ? '#ffffff' : colors.text }]}>{label}</Text>
    </Pressable>
  );
}

export function ChipRow({ children }: { children: ReactNode }) {
  return <View style={styles.chips}>{children}</View>;
}

export function SectionHeading({ children }: { children: ReactNode }) {
  const colors = useColors();
  return (
    <Text accessibilityRole="header" style={[styles.heading, { color: colors.textSecondary }]}>
      {children}
    </Text>
  );
}

/** A label and value pair for set metadata. */
export function Detail({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  const colors = useColors();
  return (
    <View style={styles.detail}>
      <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>{label}</Text>
      <Text
        selectable
        style={[styles.detailValue, { color: colors.text }, mono ? styles.mono : null]}
      >
        {value}
      </Text>
    </View>
  );
}

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    borderRadius: 12,
    padding: Spacing.three,
    minHeight: 56,
  },
  rowBody: { flex: 1, gap: 2 },
  rowTitle: { fontSize: 17, fontWeight: '600' },
  rowDetail: { fontSize: 14 },
  chevron: { fontSize: 24 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  chip: {
    borderRadius: 999,
    paddingHorizontal: Spacing.three,
    minHeight: 36,
    justifyContent: 'center',
  },
  chipText: { fontSize: 15, fontWeight: '600' },
  heading: {
    fontSize: 14,
    fontWeight: '700',
    textTransform: 'uppercase',
    marginTop: Spacing.two,
  },
  detail: { gap: 2 },
  detailLabel: { fontSize: 13, fontWeight: '600' },
  detailValue: { fontSize: 16 },
  mono: { fontFamily: 'monospace' },
});
