import { describe, expect, it } from 'vitest';

import { backdropFor } from './backdrop.ts';

describe('backdropFor', () => {
  it('has a warm backdrop for the Sun', () => {
    expect(backdropFor(1).glow).toBe('#f2994a');
  });

  it('falls back to the Sun for worlds without a backdrop yet', () => {
    expect(backdropFor(5)).toBe(backdropFor(1));
  });
});
