import { render, screen } from '@testing-library/react-native';

import { buildRules } from '@/rules/build';
import type { RulesToken } from '@/rules/types';

import { RulesText } from '../RulesText';

function tokensOf(markdown: string): RulesToken[] {
  return buildRules(`---\nversion: 1\n---\n# T\n\n## S\n\n${markdown}\n\n## Quick Reference\n`)
    .sections[0]!.tokens;
}

describe('RulesText', () => {
  it('renders headings', async () => {
    await render(<RulesText tokens={tokensOf('### Top Row\n\n#### Detail')} />);
    expect(screen.getByRole('header', { name: 'Top Row' })).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Detail' })).toBeOnTheScreen();
  });

  it('renders paragraphs with strong, emphasis and code spans', async () => {
    await render(<RulesText tokens={tokensOf('Plain **bold** and *italic* and `code`.')} />);
    expect(screen.getByText('Plain bold and italic and code.')).toBeOnTheScreen();
    expect(screen.getByText('bold')).toHaveStyle({ fontWeight: '700' });
    expect(screen.getByText('italic')).toHaveStyle({ fontStyle: 'italic' });
    expect(screen.getByText('code')).toHaveStyle({ fontFamily: 'monospace' });
  });

  it('renders unordered and ordered lists, including nested ones', async () => {
    await render(<RulesText tokens={tokensOf('- One\n- Two\n  - Inner\n\n3. Third\n4. Fourth')} />);
    expect(screen.getByText('One')).toBeOnTheScreen();
    expect(screen.getByText('Inner')).toBeOnTheScreen();
    expect(screen.getAllByText('•')).toHaveLength(3);
    expect(screen.getByText('3.')).toBeOnTheScreen();
    expect(screen.getByText('4.')).toBeOnTheScreen();
    expect(screen.getByText('Fourth')).toBeOnTheScreen();
  });

  it('shows an unknown block token as its text', async () => {
    await render(<RulesText tokens={tokensOf('> A quoted line')} />);
    expect(screen.getByTestId('rules-fallback')).toHaveTextContent('> A quoted line');
  });

  it('shows an unknown inline token as its text', async () => {
    await render(
      <RulesText
        tokens={[
          {
            type: 'paragraph',
            tokens: [
              { type: 'text', text: 'See ' },
              { type: 'link', raw: '[the site](https://example.com)', text: 'the site' },
            ],
          },
        ]}
      />,
    );
    expect(screen.getByTestId('rules-fallback')).toHaveTextContent(
      '[the site](https://example.com)',
    );
  });

  it('shows a token with no raw text by its text', async () => {
    await render(<RulesText tokens={[{ type: 'mystery', text: 'Still shown' }]} />);
    expect(screen.getByText('Still shown')).toBeOnTheScreen();
  });
});
