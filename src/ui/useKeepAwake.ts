import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';

/** Keeps the screen on while the calling screen is focused, for reading at the table. */
export function useKeepAwakeWhileFocused(tag: string) {
  useFocusEffect(
    useCallback(() => {
      // Not every device can keep the screen on; the screen still works without it.
      activateKeepAwakeAsync(tag).catch(() => {});
      return () => {
        deactivateKeepAwake(tag).catch(() => {});
      };
    }, [tag]),
  );
}
