import { describe, expect, it } from 'vitest';

import { err } from '../core/result.ts';
import { PALETTE_NAMES, readPalette } from './palette.ts';

describe('readPalette', () => {
  it('reads every colour from its CSS variable, trimmed', () => {
    const result = readPalette((name) => ` ${name}-value `);

    if (!result.ok) {
      expect.unreachable(result.error.message);
    }
    expect(Object.keys(result.value)).toEqual([...PALETTE_NAMES]);
    expect(result.value.cursor).toBe('--cursor-value');
  });

  it('returns an error naming the variable that is missing', () => {
    const result = readPalette((name) => (name === '--magic' ? '' : '#fff'));

    expect(result).toEqual(err(new Error('CSS variable --magic is not set')));
  });
});
