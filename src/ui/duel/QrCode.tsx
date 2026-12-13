import { StyleSheet, useWindowDimensions, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { qrErrorLevel } from '@/duel/qr';

import { Body } from '../kit';
import { Spacing } from '../theme';

/**
 * A duel code to scan from this screen: black on white with a quiet zone, whatever the app's
 * theme, at level M (L for long payloads), as large as the screen allows.
 */
export function QrCode({ value, label }: { value: string; label: string }) {
  const { width } = useWindowDimensions();
  const size = Math.min(width - Spacing.four * 2 - Spacing.three * 2, 420);
  return (
    <View style={styles.root}>
      <View
        style={styles.frame}
        accessible
        accessibilityRole="image"
        accessibilityLabel={label}
        testID="duel-qr"
      >
        <QRCode value={value} size={size} ecl={qrErrorLevel(value)} quietZone={0} />
      </View>
      <Body muted>Turn your screen brightness up if the other phone has trouble scanning.</Body>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: Spacing.two, alignItems: 'center' },
  frame: { backgroundColor: '#ffffff', padding: Spacing.three, borderRadius: 12 },
});
