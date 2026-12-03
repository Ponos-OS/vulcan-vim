import { describe, expect, it } from 'vitest';

import { backdropFor } from './backdrop.ts';

describe('backdropFor', () => {
  it('has a warm backdrop for the Sun', () => {
    expect(backdropFor(1).glow).toBe('#f2994a');
  });

  it('gives Mercury and Venus their own look', () => {
    expect(backdropFor(2)).not.toBe(backdropFor(1));
    expect(backdropFor(3)).not.toBe(backdropFor(2));
    expect(backdropFor(3).glow).toBe('#e8c96a');
  });

  it('falls back to the Sun for worlds without a backdrop yet', () => {
    expect(backdropFor(9)).toBe(backdropFor(1));
  });
});
