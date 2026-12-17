import { extractTagsFromText, renameTagInNotes } from './tags';

// Safari before 16.4 throws on regex lookbehind; mimic that when patterns are built.
function rejectRegExpLookbehind() {
  const NativeRegExp = RegExp;
  vi.stubGlobal(
    'RegExp',
    class extends NativeRegExp {
      constructor(pattern: string | RegExp, flags?: string) {
        if (String(pattern).includes('(?<')) {
          throw new SyntaxError('Invalid regular expression: invalid group');
        }
        super(pattern, flags);
      }
    },
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('renameTagInNotes', () => {
  test('renames only whole, unescaped, case-sensitive tags', () => {
    expect(
      renameTagInNotes(
        '##Food #FoodCourt #food #Food#Work #Work#Food',
        'Food',
        'Groceries',
      ),
    ).toBe('##Food #FoodCourt #food #Groceries#Work #Work#Groceries');
  });

  test('treats regex and replacement characters literally', () => {
    expect(renameTagInNotes('#a.b #axb', 'a.b', '$&')).toBe('#$& #axb');
  });

  test('renames adjacent tags and works without regex lookbehind', () => {
    rejectRegExpLookbehind();
    expect(renameTagInNotes('#a#a ##a #a', 'a', 'b')).toBe('#b#b ##a #b');
  });
});

describe('extractTagsFromText', () => {
  test('skips escaped tags and returns unique tags', () => {
    expect(extractTagsFromText('#a ##b #c#d x#e #a')).toEqual([
      'a',
      'c',
      'd',
      'e',
    ]);
  });
});
