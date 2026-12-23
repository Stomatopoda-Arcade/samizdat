import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';

import { checkDraft } from '@/builder/check';
import {
  ACE_TIMINGS,
  changeSuit,
  findCard,
  isSuitFull,
  TIERS,
  updateAce,
  updateCard,
  updateCharacter,
  type DraftAce,
  type DraftCard,
  type DraftCharacter,
} from '@/builder/draft';
import { removeDraftCard } from '@/builder/draftImages';
import { getDraftStorage } from '@/builder/storage';
import { useBuilderStore } from '@/builder/store';
import { LIMITS, MAX_CARDS_PER_SUIT, SUITS, type Ability, type Suit } from '@/sets/schema';

import { CardView } from '../card/CardView';
import { SUIT_LABEL, SUIT_SYMBOL } from '../card/suits';
import { confirm } from '../confirm';
import { Body, Button, ErrorText, Screen } from '../kit';
import { Chip, ChipRow, SectionHeading } from '../library/parts';
import { ImageField } from './ImageField';
import { DraftUnavailable, LimitedField, SaveStatus, Stepper, TextList } from './parts';
import { previewCard } from './preview';
import { useDraft } from './useDraft';

type ErrorFor = (field: string) => string | undefined;

export function CardEditor() {
  const router = useRouter();
  const { cardId } = useLocalSearchParams<{ cardId: string }>();
  const { draft, problem } = useDraft();
  const [preview, setPreview] = useState(false);
  const [suitError, setSuitError] = useState<string | null>(null);
  if (!draft) return <DraftUnavailable problem={problem} />;
  const { content } = draft;
  const card = findCard(content, cardId);
  if (!card) return <DraftUnavailable problem="This card is no longer in the draft." />;

  const { edit } = useBuilderStore.getState();
  const kind = card.kind === 'ace' ? 'Ace' : 'Character';
  const title = card.name.trim() || `Unnamed ${kind}`;
  const problems = checkDraft(content).filter(
    ({ place }) => place.screen === 'card' && place.cardId === card.id,
  );
  const errorFor: ErrorFor = (field) => {
    const found = problems.find((p) => p.field.replace(/\[\d+\]$/, '') === field);
    return found && `${found.label} ${found.message}`;
  };

  function chooseSuit(suit: Suit) {
    if (suit !== card!.suit && isSuitFull(content, card!.kind, suit)) {
      setSuitError(`${SUIT_LABEL[suit]} already has ${MAX_CARDS_PER_SUIT} ${kind}s, the limit.`);
      return;
    }
    setSuitError(null);
    edit((c) => changeSuit(c, cardId, suit));
  }

  async function remove() {
    const ok = await confirm(
      `Remove ${title}?`,
      'The card and its art are removed from this draft. Decks that use it will show it as ' +
        'missing after the next release.',
      'Remove',
      true,
    );
    if (!ok) return;
    router.back();
    await removeDraftCard(getDraftStorage(), cardId);
  }

  const uri = (path: string | null | undefined) =>
    path ? getDraftStorage().fileUri(draft.id, path) : undefined;

  return (
    <Screen>
      <Stack.Screen options={{ title }} />
      <SaveStatus />
      <Button
        title={preview ? 'Hide preview' : 'Preview card'}
        variant="secondary"
        onPress={() => setPreview(!preview)}
      />
      {preview ? (
        <CardView
          card={previewCard(card)}
          artUri={uri(card.image)}
          frameUri={uri(content.frames[card.suit])}
        />
      ) : null}

      <LimitedField
        label="Name"
        value={card.name}
        max={LIMITS.nameLength}
        onChange={(name) => edit((c) => updateCard(c, cardId, { name }))}
        error={errorFor('name')}
      />
      <SectionHeading>Suit</SectionHeading>
      <ChipRow>
        {SUITS.map((suit) => (
          <Chip
            key={suit}
            label={`${SUIT_SYMBOL[suit]} ${SUIT_LABEL[suit]}`}
            accessibilityLabel={SUIT_LABEL[suit]}
            selected={card.suit === suit}
            onPress={() => chooseSuit(suit)}
          />
        ))}
      </ChipRow>
      <ErrorText>{suitError}</ErrorText>

      {card.kind === 'character' ? (
        <CharacterFields card={card} errorFor={errorFor} />
      ) : (
        <AceFields card={card} errorFor={errorFor} />
      )}

      <SharedFields card={card} errorFor={errorFor} />
      <ImageField
        draft={draft}
        target={{ kind: 'art', cardId }}
        label="Art"
        problem={errorFor('image')}
      />
      <Body muted>
        Art fills a landscape 4:3 box, cropped around its centre. Location and other details stored
        in a photo are removed.
      </Body>
      <Button title={`Remove ${kind}`} variant="danger" onPress={remove} />
    </Screen>
  );
}

function AbilityFields({
  label,
  field,
  ability,
  onChange,
  errorFor,
}: {
  label: string;
  field: string;
  ability: Ability;
  onChange: (ability: Ability) => void;
  errorFor: ErrorFor;
}) {
  return (
    <>
      <LimitedField
        label={`${label} name`}
        value={ability.name}
        max={LIMITS.nameLength}
        onChange={(name) => onChange({ ...ability, name })}
        error={errorFor(`${field}.name`)}
      />
      <LimitedField
        label={`${label} text`}
        value={ability.text}
        max={LIMITS.abilityTextLength}
        onChange={(text) => onChange({ ...ability, text })}
        error={errorFor(`${field}.text`)}
        multiline
      />
    </>
  );
}

function CharacterFields({ card, errorFor }: { card: DraftCharacter; errorFor: ErrorFor }) {
  const change = (part: Partial<DraftCharacter>) =>
    useBuilderStore.getState().edit((c) => updateCharacter(c, card.id, part));
  return (
    <>
      <SectionHeading>Base stats</SectionHeading>
      <Stepper
        label="Base Attack"
        value={card.baseAttack}
        min={LIMITS.minStat}
        max={LIMITS.maxStat}
        onChange={(baseAttack) => change({ baseAttack })}
      />
      <Stepper
        label="Base Defense"
        value={card.baseDefense}
        min={LIMITS.minDefense}
        max={LIMITS.maxStat}
        onChange={(baseDefense) => change({ baseDefense })}
      />
      <SectionHeading>Abilities</SectionHeading>
      {TIERS.map((tier, i) => (
        <AbilityFields
          key={tier}
          label={`Tier ${i + 1}`}
          field={`abilities.${tier}`}
          ability={card.abilities[tier]}
          onChange={(ability) => change({ abilities: { ...card.abilities, [tier]: ability } })}
          errorFor={errorFor}
        />
      ))}
      <AbilityFields
        label="Leader ability"
        field="leader"
        ability={card.leader}
        onChange={(leader) => change({ leader })}
        errorFor={errorFor}
      />
    </>
  );
}

function AceFields({ card, errorFor }: { card: DraftAce; errorFor: ErrorFor }) {
  const change = (part: Partial<DraftAce>) =>
    useBuilderStore.getState().edit((c) => updateAce(c, card.id, part));
  // An Ace with no timing is played in the Main phase, so that choice stands for both.
  const timing = card.timing.trim() ? card.timing : ACE_TIMINGS[0];
  const isStandard = (ACE_TIMINGS as readonly string[]).includes(timing);
  const [writing, setWriting] = useState(false);
  const custom = writing || !isStandard;
  return (
    <>
      <SectionHeading>Timing</SectionHeading>
      <ChipRow>
        {ACE_TIMINGS.map((option) => (
          <Chip
            key={option}
            label={option}
            selected={!custom && timing === option}
            onPress={() => {
              setWriting(false);
              change({ timing: option });
            }}
          />
        ))}
        <Chip label="Custom" selected={custom} onPress={() => setWriting(true)} />
      </ChipRow>
      {custom ? (
        <LimitedField
          label="Custom timing"
          value={card.timing}
          max={LIMITS.abilityTextLength}
          onChange={(text) => {
            setWriting(true);
            change({ timing: text });
          }}
          error={errorFor('timing')}
          multiline
        />
      ) : null}
      <SectionHeading>Effect</SectionHeading>
      <AbilityFields
        label="Effect"
        field="effect"
        ability={card.effect}
        onChange={(effect) => change({ effect })}
        errorFor={errorFor}
      />
      <Body muted>The effect name is optional.</Body>
    </>
  );
}

function SharedFields({ card, errorFor }: { card: DraftCard; errorFor: ErrorFor }) {
  const { edit } = useBuilderStore.getState();
  return (
    <>
      <SectionHeading>Extras</SectionHeading>
      <TextList
        label="Tags"
        itemLabel="tag"
        items={card.tags}
        maxItems={LIMITS.tags}
        maxLength={LIMITS.tagLength}
        onChange={(tags) => edit((c) => updateCard(c, card.id, { tags }))}
        error={errorFor('tags')}
      />
      <LimitedField
        label="Flavor text"
        value={card.flavor}
        max={LIMITS.flavorLength}
        onChange={(flavor) => edit((c) => updateCard(c, card.id, { flavor }))}
        error={errorFor('flavor')}
        multiline
      />
    </>
  );
}
