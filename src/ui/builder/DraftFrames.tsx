import { SUITS } from '@/sets/schema';

import { SUIT_LABEL } from '../card/suits';
import { Body, Screen } from '../kit';
import { ImageField } from './ImageField';
import { DraftUnavailable, SaveStatus } from './parts';
import { useDraft } from './useDraft';

export function DraftFrames() {
  const { draft, problem } = useDraft();
  if (!draft) return <DraftUnavailable problem={problem} />;
  return (
    <Screen>
      <Body muted>
        A frame is an image behind every card of a suit. Bring your own: portrait, 750 × 1050 pixels
        is a good size, with a transparent middle so the text stays readable. Without one, the app
        draws a frame in the suit&apos;s colour.
      </Body>
      {SUITS.map((suit) => (
        <ImageField
          key={suit}
          draft={draft}
          target={{ kind: 'frame', suit }}
          label={`${SUIT_LABEL[suit]} frame`}
        />
      ))}
      <SaveStatus />
    </Screen>
  );
}
