import { useRouter } from 'expo-router';

import { checkDraft } from '@/builder/check';
import { draftCards } from '@/builder/draft';
import { listDrafts } from '@/builder/repository';
import { useBuilderStore } from '@/builder/store';

import { Body, Button, ErrorText, Screen } from '../kit';
import { ListRow, plural } from '../library/parts';
import { useLibraryData } from '../library/useLibraryData';

export function DraftList() {
  const router = useRouter();
  const revision = useBuilderStore((s) => s.revision);
  const state = useLibraryData(
    async (db) =>
      (await listDrafts(db)).map((draft) => ({ ...draft, problems: checkDraft(draft.content) })),
    [revision],
  );

  if (state.status === 'loading') return <Screen>{null}</Screen>;
  if (state.status === 'error') {
    return (
      <Screen>
        <ErrorText>{state.error}</ErrorText>
      </Screen>
    );
  }
  return (
    <Screen>
      {state.data.length === 0 ? (
        <Body muted>
          A set is a group of Character and Ace cards that players build decks from. Write your own
          here, then share it as a file that any player can import. To start from a set you have,
          open it in the Library and choose “Edit a copy”.
        </Body>
      ) : (
        state.data.map((draft) => (
          <ListRow
            key={draft.id}
            title={draft.content.name.trim() || 'Unnamed set'}
            detail={[
              plural(draftCards(draft.content).length, 'card'),
              draft.releasedVersion ? `Version ${draft.releasedVersion} released` : 'Not released',
              draft.problems.length > 0
                ? `⚠ ${plural(draft.problems.length, 'problem')} to fix`
                : '✓ Ready to release',
            ].join('\n')}
            onPress={() =>
              router.push({ pathname: '/drafts/[draftId]', params: { draftId: draft.id } })
            }
          />
        ))
      )}
      <Button title="New set" onPress={() => router.push('/drafts/new')} />
    </Screen>
  );
}
