import { render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const table = '| a | b |\n| - | - |\n| 1 | 2 |';

// The GFM module is cached once loaded, so each test starts from a fresh one.
async function renderMarkdown(children: string) {
  vi.resetModules();
  const { Markdown } = await import('./Markdown');
  return render(<Markdown>{children}</Markdown>);
}

describe('Markdown', () => {
  afterEach(() => {
    vi.doUnmock('remark-gfm');
  });

  it('renders GitHub flavoured markdown when remark-gfm loads', async () => {
    await renderMarkdown(table);

    expect(await screen.findByRole('table')).toBeInTheDocument();
  });

  it('still renders markdown without GFM when remark-gfm fails to load', async () => {
    // Safari before 16.4 fails to parse a dependency of remark-gfm.
    vi.doMock('remark-gfm', () => {
      throw new SyntaxError('Invalid regular expression: invalid group');
    });

    await renderMarkdown(`**bold**\n\n${table}`);

    await waitFor(() =>
      expect(screen.getByText('bold').tagName).toBe('STRONG'),
    );
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });
});
