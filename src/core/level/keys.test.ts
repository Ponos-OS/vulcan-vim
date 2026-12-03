import { describe, expect, it } from 'vitest';

import { err, ok } from '../result.ts';
import { parseKeys } from './keys.ts';

describe('parseKeys', () => {
  it('splits plain characters', () => {
    expect(parseKeys('3l')).toEqual(ok(['3', 'l']));
  });

  it('reads special keys in angle brackets', () => {
    expect(parseKeys('<C-d>x<Esc><lt>')).toEqual(
      ok(['Ctrl-d', 'x', 'Esc', '<']),
    );
  });

  it('rejects unknown and unclosed keys', () => {
    expect(parseKeys('<Foo>')).toEqual(err(new Error('Unknown key <Foo>')));
    expect(parseKeys('a<Esc')).toEqual(
      err(new Error('Unclosed "<" at 1 in "a<Esc"')),
    );
  });
});
