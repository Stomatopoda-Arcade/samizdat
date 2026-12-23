import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

import type { Draft } from '@/builder/draft';
import { useBuilderStore } from '@/builder/store';

/**
 * The draft named by the route, open for editing. Unsaved edits are written when the screen
 * closes or loses focus, and when the app leaves the foreground.
 */
export function useDraft(): { draft: Draft | null; problem: string | null } {
  const { draftId } = useLocalSearchParams<{ draftId: string }>();
  const draft = useBuilderStore((s) => s.draft);
  const [problem, setProblem] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      const { open, flush } = useBuilderStore.getState();
      open(draftId).then(
        (found) => active && setProblem(found ? null : 'This draft no longer exists.'),
        (e: unknown) => active && setProblem(e instanceof Error ? e.message : String(e)),
      );
      return () => {
        active = false;
        void flush();
      };
    }, [draftId]),
  );

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') void useBuilderStore.getState().flush();
    });
    return () => subscription.remove();
  }, []);

  return { draft: draft?.id === draftId ? draft : null, problem };
}
