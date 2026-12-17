import ReactMarkdown from 'react-markdown';
import type { Components } from 'react-markdown';

import type { CSSProperties } from '@actual-app/components/styles';
import { Text } from '@actual-app/components/text';
import { css } from '@emotion/css';
import rehypeExternalLinks from 'rehype-external-links';

import { markdownBaseStyles, useRemarkPlugins } from '#util/markdown';

const rehypePlugins = [
  [rehypeExternalLinks, { target: '_blank', rel: ['noopener', 'noreferrer'] }],
] satisfies Parameters<typeof ReactMarkdown>[0]['rehypePlugins'];

type MarkdownProps = {
  children: string;
  style?: CSSProperties;
  /** Per-element overrides, e.g. a custom `blockquote` renderer. */
  components?: Components;
  /**
   * Treat blank lines as visible line breaks (how notes are written) rather
   * than as paragraph separators. Defaults to on to match existing notes.
   */
  preserveBlankLines?: boolean;
};

/**
 * Renders markdown with the app's standard plugin set and base styles: GitHub
 * flavoured markdown and links opening in a new tab.
 */
export function Markdown({
  children,
  style,
  components,
  preserveBlankLines = true,
}: MarkdownProps) {
  // Notes-style rendering keeps blank lines as visible line breaks; standard
  // markdown lets them separate paragraphs, as on the website.
  const remarkPlugins = useRemarkPlugins(preserveBlankLines);

  return (
    <Text className={css([markdownBaseStyles, { display: 'block' }, style])}>
      <ReactMarkdown
        remarkPlugins={remarkPlugins}
        rehypePlugins={rehypePlugins}
        components={components}
      >
        {children}
      </ReactMarkdown>
    </Text>
  );
}
