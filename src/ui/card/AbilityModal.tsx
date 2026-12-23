import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { Ability } from '@/sets/schema';

import { Button, useColors } from '../kit';
import { Spacing } from '../theme';

/** One ability in full, over the current screen. Render it only while an ability is open. */
export function AbilityModal({
  label,
  ability,
  onClose,
}: {
  label: string;
  ability: Ability;
  onClose: () => void;
}) {
  const colors = useColors();
  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      {/* A sibling of the panel, not its parent, so taps on the panel don't close it and its
          text can scroll. Screen readers use the Close button instead. */}
      <Pressable
        testID="ability-backdrop"
        accessible={false}
        onPress={onClose}
        style={[StyleSheet.absoluteFill, styles.backdrop]}
      />
      <SafeAreaView pointerEvents="box-none" style={styles.frame}>
        <View
          testID="ability-modal"
          accessibilityViewIsModal
          style={[styles.panel, { backgroundColor: colors.backgroundElement }]}
        >
          <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text>
          <Text accessibilityRole="header" style={[styles.name, { color: colors.text }]}>
            {ability.name}
          </Text>
          <ScrollView style={styles.scroll}>
            <Text style={[styles.text, { color: colors.text }]}>{ability.text}</Text>
          </ScrollView>
          <Button title="Close" onPress={onClose} />
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { backgroundColor: 'rgba(0, 0, 0, 0.6)' },
  frame: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  panel: {
    width: '88%',
    maxWidth: 480,
    maxHeight: '90%',
    borderRadius: 16,
    padding: Spacing.four,
    gap: Spacing.two,
  },
  label: { fontSize: 13, fontWeight: '700', textTransform: 'uppercase' },
  name: { fontSize: 20, fontWeight: '700' },
  // Only as tall as the text, and shrinks to scroll when the panel reaches its maximum height.
  scroll: { flexGrow: 0, flexShrink: 1, marginBottom: Spacing.two },
  text: { fontSize: 16, lineHeight: 23 },
});
