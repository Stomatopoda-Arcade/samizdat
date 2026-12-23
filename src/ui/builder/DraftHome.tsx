import { Stack, useRouter } from 'expo-router';
import { useState } from 'react';
import { Text, useColorScheme } from 'react-native';

import { checkDraft, type Problem } from '@/builder/check';
import { addCard, countInSuit, draftCards, isSuitFull } from '@/builder/draft';
import { deleteDraft, getDraftStorage } from '@/builder/storage';
import { useBuilderStore } from '@/builder/store';
import { getDb } from '@/db';
import { MAX_CARDS_PER_SUIT, SUITS, type CardKind, type Suit } from '@/sets/schema';

import { SUIT_LABEL, SUIT_SYMBOL, suitColor } from '../card/suits';
import { confirm } from '../confirm';
import { Body, Button, ErrorText, Screen } from '../kit';
import { ListRow, plural, SectionHeading } from '../library/parts';
import { DraftUnavailable, Group, SaveStatus } from './parts';
import { useDraft } from './useDraft';

/** Problems found in a draft. Choosing one opens the screen where it can be fixed. */
export function ProblemList({ draftId, problems }: { draftId: string; problems: Problem[] }) {
  const router = useRouter();
  function open({ place }: Problem) {
    if (place.screen === 'card') {
      const params = { draftId, cardId: place.cardId };
      router.push({ pathname: '/drafts/[draftId]/card/[cardId]', params });
    } else if (place.screen === 'cards') {
      router.dismissTo({ pathname: '/drafts/[draftId]', params: { draftId } });
    } else {
      router.push({ pathname: `/drafts/[draftId]/${place.screen}`, params: { draftId } });
    }
  }
  return problems.map((problem, i) => (
    <ListRow
      key={`${i} ${problem.text}`}
      title={`⚠ ${problem.text}`}
      onPress={() => open(problem)}
    />
  ));
}

export function DraftHome() {
  const router = useRouter();
  const { draft, problem } = useDraft();
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (!draft) return <DraftUnavailable problem={problem} />;

  const { id: draftId, content, releasedVersion } = draft;
  const problems = checkDraft(content);
  const cards = draftCards(content);
  const name = content.name.trim() || 'Unnamed set';

  const openCard = (cardId: string) =>
    router.push({ pathname: '/drafts/[draftId]/card/[cardId]', params: { draftId, cardId } });

  function add(kind: CardKind, suit: Suit) {
    const { edit } = useBuilderStore.getState();
    let cardId: string | null = null;
    edit((current) => {
      const added = addCard(current, kind, suit);
      cardId = added.cardId;
      return added.content;
    });
    if (cardId) openCard(cardId);
  }

  async function remove() {
    const ok = await confirm(
      `Delete ${name}?`,
      releasedVersion
        ? 'The draft and its images are deleted from this device. If the set is installed, it stays in your Library.'
        : "The draft and its images are deleted from this device. It was never released, so it can't be recovered.",
      'Delete',
      true,
    );
    if (!ok) return;
    setBusy(true);
    setError(null);
    try {
      const { close, bump } = useBuilderStore.getState();
      const db = await getDb();
      await close();
      await deleteDraft(db, getDraftStorage(), draftId);
      bump();
      router.dismissTo('/drafts');
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  }

  const addButton = (kind: CardKind, suit: Suit) => {
    const label = kind === 'ace' ? 'Ace' : 'Character';
    return isSuitFull(content, kind, suit) ? (
      <Body muted>
        {SUIT_LABEL[suit]} has {countInSuit(content, kind, suit)} {label}s. A suit can have at most{' '}
        {MAX_CARDS_PER_SUIT}.
      </Body>
    ) : (
      <Button
        title={`Add ${SUIT_LABEL[suit]} ${label}`}
        variant="secondary"
        onPress={() => add(kind, suit)}
      />
    );
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: name }} />
      <SaveStatus />
      <Body muted>
        {releasedVersion ? `Version ${releasedVersion} released. ` : 'Not released yet. '}
        Changes are saved on this device as you type. Drafts aren&apos;t included in backups.
      </Body>
      <Button
        title="Set details"
        variant="secondary"
        onPress={() => router.push({ pathname: '/drafts/[draftId]/details', params: { draftId } })}
      />
      <Button
        title="Suit frames"
        variant="secondary"
        onPress={() => router.push({ pathname: '/drafts/[draftId]/frames', params: { draftId } })}
      />
      <Button
        title="Release and share"
        onPress={() => router.push({ pathname: '/drafts/[draftId]/release', params: { draftId } })}
      />

      {problems.length === 0 ? (
        <Body>✓ Ready to release.</Body>
      ) : (
        <>
          <SectionHeading>{plural(problems.length, 'problem')} to fix</SectionHeading>
          <ProblemList draftId={draftId} problems={problems} />
        </>
      )}

      {SUITS.map((suit) => (
        <Group key={suit}>
          <SectionHeading>
            {SUIT_SYMBOL[suit]} {SUIT_LABEL[suit]}
          </SectionHeading>
          {cards
            .filter((card) => card.suit === suit)
            .map((card) => (
              <ListRow
                key={card.id}
                title={card.name.trim() || `Unnamed ${card.kind === 'ace' ? 'Ace' : 'Character'}`}
                detail={card.kind === 'ace' ? 'Ace' : 'Character'}
                leading={
                  <Text style={{ fontSize: 24, color: suitColor(suit, scheme) }}>
                    {SUIT_SYMBOL[suit]}
                  </Text>
                }
                onPress={() => openCard(card.id)}
              />
            ))}
          {addButton('character', suit)}
          {addButton('ace', suit)}
        </Group>
      ))}

      <Button title="Delete draft" variant="danger" onPress={remove} busy={busy} />
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}
