import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Linking from 'expo-linking';
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { DuelCodeError } from '@/duel/envelope';
import { DuelStateError } from '@/duel/machine';

import { Body, Button, ErrorText } from '../kit';
import { Spacing } from '../theme';

/** How long the same rejected code is ignored, so it isn't re-checked on every frame. */
const REPEAT_IGNORE_MS = 2500;

/**
 * A QR-only camera scanner. `onScan` handles a scanned code; when it throws a
 * `DuelCodeError` the message is shown inline and scanning continues.
 */
export function Scanner({ onScan }: { onScan: (text: string) => Promise<void> }) {
  const [permission, requestPermission] = useCameraPermissions();
  const [focused, setFocused] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false);
  const lastRejected = useRef<{ text: string; at: number } | null>(null);

  // Only one camera preview may run at a time: unmount it when the screen loses focus.
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );

  const handle = useCallback(
    async ({ data }: { data: string }) => {
      if (busy.current) return;
      const last = lastRejected.current;
      if (last && last.text === data && Date.now() - last.at < REPEAT_IGNORE_MS) return;
      busy.current = true;
      try {
        await onScan(data);
        setError(null);
      } catch (e) {
        lastRejected.current = { text: data, at: Date.now() };
        if (e instanceof DuelCodeError || e instanceof DuelStateError) setError(e.message);
        else setError(e instanceof Error ? e.message : String(e));
      } finally {
        busy.current = false;
      }
    },
    [onScan],
  );

  if (!permission) return <Body muted>Checking camera access…</Body>;

  if (!permission.granted) {
    return permission.canAskAgain ? (
      <View style={styles.message}>
        <Body>Samizdat needs the camera to scan the other player&apos;s duel code.</Body>
        <Button title="Allow camera" onPress={requestPermission} />
      </View>
    ) : (
      <View style={styles.message}>
        <Body>
          Camera access is turned off for Samizdat. Turn it on in Settings to scan duel codes.
        </Body>
        <Button title="Open Settings" onPress={() => Linking.openSettings()} />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <View style={styles.camera}>
        {focused ? (
          <CameraView
            style={StyleSheet.absoluteFill}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={handle}
          />
        ) : null}
      </View>
      <ErrorText>{error}</ErrorText>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: Spacing.two },
  camera: {
    aspectRatio: 1,
    width: '100%',
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#000',
  },
  message: { gap: Spacing.three },
});
