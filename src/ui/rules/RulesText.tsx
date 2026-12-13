import { Fragment, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { RulesToken } from '@/rules/types';

import { useColors } from '../kit';
import { Spacing } from '../theme';

/**
 * Draws rules tokens: headings, paragraphs, lists, emphasis, strong and code spans. Anything
 * else is shown as its source text, so nothing in the rules is silently dropped.
 */
export function RulesText({ tokens }: { tokens: readonly RulesToken[] }) {
  return (
    <View style={styles.blocks}>
      {tokens.map((token, i) => (
        <Block key={i} token={token} />
      ))}
    </View>
  );
}

const fallbackText = (token: RulesToken) => token.raw ?? token.text ?? '';

function Block({ token }: { token: RulesToken }) {
  const colors = useColors();
  switch (token.type) {
    case 'space':
      return null;
    case 'heading':
      return (
        <Text
          accessibilityRole="header"
          style={[(token.depth ?? 3) <= 3 ? styles.h3 : styles.h4, { color: colors.text }]}
        >
          <Inline tokens={token.tokens} text={token.text} />
        </Text>
      );
    case 'paragraph':
    case 'text':
      return (
        <Text style={[styles.body, { color: colors.text }]}>
          <Inline tokens={token.tokens} text={token.text} />
        </Text>
      );
    case 'list':
      return <List token={token} />;
    default:
      return (
        <Text testID="rules-fallback" style={[styles.body, { color: colors.text }]}>
          {fallbackText(token)}
        </Text>
      );
  }
}

function List({ token }: { token: RulesToken }) {
  const colors = useColors();
  const start = typeof token.start === 'number' ? token.start : 1;
  return (
    <View style={styles.list}>
      {(token.items ?? []).map((item, i) => (
        <View key={i} style={styles.item}>
          <Text style={[styles.body, styles.marker, { color: colors.textSecondary }]}>
            {token.ordered ? `${start + i}.` : '•'}
          </Text>
          <View style={styles.itemBody}>
            {(item.tokens ?? []).map((child, j) => (
              <Block key={j} token={child} />
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

function Inline({ tokens, text }: { tokens?: readonly RulesToken[]; text?: string }): ReactNode {
  if (!tokens) return text ?? null;
  return tokens.map((token, i) => <Fragment key={i}>{inline(token)}</Fragment>);
}

function inline(token: RulesToken): ReactNode {
  switch (token.type) {
    case 'text':
      return <Inline tokens={token.tokens} text={token.text} />;
    case 'strong':
      return (
        <Text style={styles.strong}>
          <Inline tokens={token.tokens} text={token.text} />
        </Text>
      );
    case 'em':
      return (
        <Text style={styles.em}>
          <Inline tokens={token.tokens} text={token.text} />
        </Text>
      );
    case 'codespan':
      return <Text style={styles.code}>{token.text}</Text>;
    default:
      return <Text testID="rules-fallback">{fallbackText(token)}</Text>;
  }
}

const styles = StyleSheet.create({
  blocks: { gap: Spacing.three },
  h3: { fontSize: 20, fontWeight: '700', marginTop: Spacing.two },
  h4: { fontSize: 17, fontWeight: '700' },
  body: { fontSize: 17, lineHeight: 25 },
  list: { gap: Spacing.two },
  item: { flexDirection: 'row', gap: Spacing.two },
  marker: { minWidth: 20 },
  itemBody: { flex: 1, gap: Spacing.two },
  strong: { fontWeight: '700' },
  em: { fontStyle: 'italic' },
  code: { fontFamily: 'monospace' },
});
