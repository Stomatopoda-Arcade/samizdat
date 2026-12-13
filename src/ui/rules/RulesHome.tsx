import { useRouter } from 'expo-router';

import { contentsSections, QUICK_REFERENCE_SLUG, RULES } from '@/rules';

import { Body, Screen, Title } from '../kit';
import { ListRow, SectionHeading } from '../library/parts';

export function RulesHome() {
  const router = useRouter();
  const open = (slug: string) => router.push({ pathname: '/rules/[slug]', params: { slug } });
  return (
    <Screen>
      <Title>{RULES.title}</Title>
      <Body muted>Version {RULES.version}</Body>
      <ListRow
        title="Quick reference"
        detail="Turn sequence and combat on one screen"
        onPress={() => open(QUICK_REFERENCE_SLUG)}
      />
      <SectionHeading>Contents</SectionHeading>
      {contentsSections().map((section) => (
        <ListRow key={section.slug} title={section.title} onPress={() => open(section.slug)} />
      ))}
    </Screen>
  );
}
