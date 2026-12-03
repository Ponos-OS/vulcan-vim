import { describe, expect, it } from 'vitest';

import { parseKeys } from './keys.ts';

describe('parseKeys', () => {
  it('splits plain characters', () => {
    expect(parseKeys('3l')).toEqual(['3', 'l']);
  });

  it('reads special keys in angle brackets', () => {
    expect(parseKeys('<C-d>x<Esc><lt>')).toEqual(['Ctrl-d', 'x', 'Esc', '<']);
  });

  it('rejects unknown and unclosed keys', () => {
    expect(() => parseKeys('<Foo>')).toThrow('Unknown key <Foo>');
    expect(() => parseKeys('a<Esc')).toThrow('Unclosed');
  });
});
