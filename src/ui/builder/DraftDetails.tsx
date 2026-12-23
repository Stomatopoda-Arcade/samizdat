import { checkDraft } from '@/builder/check';
import type { DraftContent } from '@/builder/draft';
import { useBuilderStore } from '@/builder/store';
import { LIMITS } from '@/sets/schema';

import { Body, Screen } from '../kit';
import { SectionHeading } from '../library/parts';
import { DraftUnavailable, LimitedField, SaveStatus, TextList } from './parts';
import { useDraft } from './useDraft';

export function DraftDetails() {
  const { draft, problem } = useDraft();
  if (!draft) return <DraftUnavailable problem={problem} />;
  const { content } = draft;
  const problems = checkDraft(content).filter((p) => p.place.screen === 'details');
  const errorFor = (field: string) =>
    problems.find((p) => p.field.replace(/\[\d+\]$/, '') === field)?.text;
  const change = (part: Partial<DraftContent>) =>
    useBuilderStore.getState().edit((c) => ({ ...c, ...part }));
  const changeUniverse = (part: Partial<DraftContent['universe']>) =>
    useBuilderStore.getState().edit((c) => ({ ...c, universe: { ...c.universe, ...part } }));

  return (
    <Screen>
      <SaveStatus />
      <LimitedField
        label="Set name"
        value={content.name}
        max={LIMITS.nameLength}
        onChange={(name) => change({ name })}
        error={errorFor('name')}
      />
      <LimitedField
        label="Set description"
        value={content.description}
        max={LIMITS.descriptionLength}
        onChange={(description) => change({ description })}
        error={errorFor('description')}
        multiline
      />
      <TextList
        label="Authors"
        itemLabel="author"
        items={content.authors}
        maxItems={LIMITS.authors}
        maxLength={LIMITS.authorLength}
        onChange={(authors) => change({ authors })}
        error={errorFor('authors')}
      />
      <Body muted>
        Everyone who receives the set can see these names. You can use any name, or none.
      </Body>
      <LimitedField
        label="License"
        value={content.license}
        max={LIMITS.licenseLength}
        onChange={(license) => change({ license })}
        error={errorFor('license')}
        placeholder="Such as CC-BY-SA-4.0"
      />
      <SectionHeading>Universe</SectionHeading>
      <LimitedField
        label="Universe name"
        value={content.universe.name}
        max={LIMITS.nameLength}
        onChange={(name) => changeUniverse({ name })}
        error={errorFor('universe.name')}
      />
      <LimitedField
        label="Universe description"
        value={content.universe.description}
        max={LIMITS.descriptionLength}
        onChange={(description) => changeUniverse({ description })}
        error={errorFor('universe.description')}
        multiline
      />
      <Body muted>
        Sets in the same universe are listed together. Players see the universe name and description
        from the set they installed last.
      </Body>
    </Screen>
  );
}
