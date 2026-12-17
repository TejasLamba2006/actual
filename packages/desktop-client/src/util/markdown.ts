import { useEffect, useMemo, useState } from 'react';
import type { Options } from 'react-markdown';

import { styles } from '@actual-app/components/styles';
import { theme } from '@actual-app/components/theme';
import { css } from '@emotion/css';
import { newlineToBreak } from 'mdast-util-newline-to-break';

type BlankLineHandler = (
  this: {
    enter(node: { type: 'break' }, token: unknown): void;
    exit(token: unknown): void;
  },
  token: unknown,
) => void;

type FromMarkdownExtension = {
  enter: { lineEndingBlank: BlankLineHandler };
  exit: { lineEndingBlank: BlankLineHandler };
};

export function sequentialNewlinesPlugin(this: {
  // `& object` lets unified's `Data`, which has none of these fields, still match
  data(): { fromMarkdownExtensions?: FromMarkdownExtension[] } & object;
}) {
  // Adapted from https://codesandbox.io/s/create-react-app-forked-h3rmcy?file=/src/sequentialNewlinePlugin.js:0-774
  const data = this.data();

  (data.fromMarkdownExtensions ??= []).push({
    enter: {
      lineEndingBlank(token) {
        this.enter({ type: 'break' }, token);
      },
    },
    exit: {
      lineEndingBlank(token) {
        this.exit(token);
      },
    },
  });
}

export function remarkBreaks() {
  return newlineToBreak;
}

export const markdownBaseStyles = css({
  overflowWrap: 'break-word',
  '& p': {
    margin: 0,
    ':not(:first-child)': {
      marginTop: '0.25rem',
    },
  },
  '& ul, & ol': {
    listStylePosition: 'inside',
    margin: 0,
    paddingLeft: 0,
  },
  '&>* ul, &>* ol': {
    marginLeft: '1.5rem',
  },
  '& li>p': {
    display: 'contents',
  },
  '& blockquote': {
    paddingLeft: '0.75rem',
    borderLeft: '3px solid ' + theme.markdownDark,
    margin: 0,
  },
  '& hr': {
    borderTop: 'none',
    borderLeft: 'none',
    borderRight: 'none',
    borderBottom: '1px solid ' + theme.markdownNormal,
  },
  '& code': {
    backgroundColor: theme.markdownLight,
    padding: '0.1rem 0.5rem',
    borderRadius: '0.25rem',
  },
  '& pre': {
    padding: '0.5rem',
    backgroundColor: theme.markdownLight,
    textAlign: 'left',
    borderRadius: '0.5rem',
    margin: 0,
    ':not(:first-child)': {
      marginTop: '0.25rem',
    },
    '& code': {
      background: 'inherit',
      padding: 0,
      borderRadius: 0,
    },
  },
  '& table, & th, & td': {
    border: '1px solid ' + theme.markdownNormal,
  },
  '& table': {
    borderCollapse: 'collapse',
    wordBreak: 'break-word',
  },
  '& td': {
    padding: '0.25rem 0.75rem',
  },
  '& h3': styles.mediumText,
});

type PluggableList = NonNullable<Options['remarkPlugins']>;
// Wrapped because a plugin is a function, which state setters would call.
type RemarkGfm = { plugin: PluggableList[number] | null };

let remarkGfm: RemarkGfm | undefined;
let remarkGfmPromise: Promise<RemarkGfm> | undefined;

// remark-gfm is loaded on demand because one of its dependencies contains a
// regex lookbehind literal, which is a syntax error on Safari before 16.4. In a
// separate chunk that failure only costs us GFM instead of the whole app.
function loadRemarkGfm() {
  remarkGfmPromise ??= import('remark-gfm').then(
    module => (remarkGfm = { plugin: module.default }),
    () => (remarkGfm = { plugin: null }),
  );
  return remarkGfmPromise;
}

/**
 * Remark plugins for rendering markdown. GitHub flavoured markdown is added
 * once it has loaded, and left out if the browser cannot run it.
 */
export function useRemarkPlugins(preserveBlankLines = true): PluggableList {
  const [gfm, setGfm] = useState(remarkGfm);

  useEffect(() => {
    if (!gfm) {
      let cancelled = false;
      void loadRemarkGfm().then(loaded => {
        if (!cancelled) setGfm(loaded);
      });
      return () => {
        cancelled = true;
      };
    }
  }, [gfm]);

  return useMemo(() => {
    const gfmPlugins = gfm?.plugin ? [gfm.plugin] : [];
    return preserveBlankLines
      ? [sequentialNewlinesPlugin, ...gfmPlugins, remarkBreaks]
      : gfmPlugins;
  }, [gfm, preserveBlankLines]);
}
