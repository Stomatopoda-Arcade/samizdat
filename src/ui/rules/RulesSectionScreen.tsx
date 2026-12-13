import { Stack, useLocalSearchParams, useRouter } from 'expo-router';

import { contentsSections, getRulesSection, QUICK_REFERENCE_SLUG } from '@/rules';

import { Body, Screen } from '../kit';
import { ListRow } from '../library/parts';
import { RulesText } from './RulesText';

export function RulesSectionScreen() {
  const router = useRouter();
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const section = getRulesSection(slug);
  if (!section) {
    return (
      <Screen>
        <Body muted>This rules section doesn&apos;t exist.</Body>
      </Screen>
    );
  }

  const contents = contentsSections();
  const next = contents[contents.findIndex((s) => s.slug === section.slug) + 1];

  return (
    <Screen>
      <Stack.Screen
        options={{ title: slug === QUICK_REFERENCE_SLUG ? 'Quick reference' : section.title }}
      />
      <RulesText tokens={section.tokens} />
      {next && slug !== QUICK_REFERENCE_SLUG ? (
        <ListRow
          title={next.title}
          detail="Next section"
          onPress={() => router.replace({ pathname: '/rules/[slug]', params: { slug: next.slug } })}
        />
      ) : null}
    </Screen>
  );
}
