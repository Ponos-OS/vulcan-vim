import { describe, expect, it } from 'vitest';

import { PALETTE_NAMES, readPalette } from './palette.ts';

describe('readPalette', () => {
  it('reads every colour from its CSS variable, trimmed', () => {
    const palette = readPalette((name) => ` ${name}-value `);

    expect(Object.keys(palette)).toEqual([...PALETTE_NAMES]);
    expect(palette.cursor).toBe('--cursor-value');
  });

  it('fails loudly when a variable is missing', () => {
    expect(() =>
      readPalette((name) => (name === '--magic' ? '' : '#fff')),
    ).toThrow('--magic');
  });
});
