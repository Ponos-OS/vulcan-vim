import { describe, expect, it } from 'vitest';

import { GLYPH_COUNT, glyphIndex, glyphRect } from './atlas.ts';

describe('glyph atlas layout', () => {
  it('covers the printable ASCII range', () => {
    expect(GLYPH_COUNT).toBe(95);
    expect(glyphIndex(' ')).toBe(0);
    expect(glyphIndex('~')).toBe(94);
  });

  it('falls back to a question mark outside the range', () => {
    expect(glyphIndex('é')).toBe(glyphIndex('?'));
    expect(glyphIndex('\n')).toBe(glyphIndex('?'));
  });

  it('places glyphs in columns and colours in rows', () => {
    const cell = { width: 10, height: 20 };

    expect(glyphRect(cell, 0, ' ')).toEqual({ sx: 0, sy: 0, sw: 10, sh: 20 });
    expect(glyphRect(cell, 2, 'A')).toEqual({
      sx: ('A'.charCodeAt(0) - 32) * 10,
      sy: 40,
      sw: 10,
      sh: 20,
    });
  });
});
