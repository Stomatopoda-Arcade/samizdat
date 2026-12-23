import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { Draft } from '@/builder/draft';
import { imageAt, setDraftImage, type ImageTarget } from '@/builder/draftImages';
import { chooseImage, type ImageSource } from '@/builder/images';
import { getDraftStorage } from '@/builder/storage';
import { useBuilderStore } from '@/builder/store';

import { Body, Button, ErrorText } from '../kit';
import { SectionHeading } from '../library/parts';
import { Spacing } from '../theme';

/** Shows a card's art or a suit's frame, and lets the author choose or remove it. */
export function ImageField({
  draft,
  target,
  label,
  problem,
}: {
  draft: Draft;
  target: ImageTarget;
  label: string;
  problem?: string | null;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const path = imageAt(draft.content, target);

  async function run(task: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await task();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  const choose = (source: ImageSource) =>
    run(async () => {
      // Android can close the app while its picker is open, so save first.
      await useBuilderStore.getState().flush();
      const image = await chooseImage(source, target.kind);
      if (image) await setDraftImage(getDraftStorage(), target, image);
    });

  return (
    <View style={styles.field}>
      <SectionHeading>{label}</SectionHeading>
      {path ? (
        <Image
          testID={`image-${target.kind === 'art' ? 'art' : target.suit}`}
          accessibilityLabel={label}
          source={{ uri: getDraftStorage().fileUri(draft.id, path) }}
          contentFit="contain"
          style={target.kind === 'art' ? styles.art : styles.frame}
        />
      ) : (
        <Body muted>None chosen.</Body>
      )}
      <Button
        title="Choose from photos"
        variant="secondary"
        onPress={() => choose('photos')}
        busy={busy}
      />
      <Button
        title="Choose from files"
        variant="secondary"
        onPress={() => choose('files')}
        disabled={busy}
      />
      {path ? (
        <Button
          title={`Remove ${label.toLowerCase()}`}
          variant="secondary"
          onPress={() => run(() => setDraftImage(getDraftStorage(), target, null))}
          disabled={busy}
        />
      ) : null}
      <ErrorText>{error ?? problem}</ErrorText>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: Spacing.two },
  art: { width: '100%', aspectRatio: 4 / 3 },
  frame: { width: 150, aspectRatio: 5 / 7, alignSelf: 'center' },
});
