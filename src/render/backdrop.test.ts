import { describe, expect, it } from 'vitest';

import { backdropFor, isBackdropName } from './backdrop.ts';

describe('backdropFor', () => {
  it('has a warm backdrop for the Sun', () => {
    expect(backdropFor('sun').glow).toBe('#f2994a');
  });

  it('gives Mercury and Venus their own look', () => {
    expect(backdropFor('mercury')).not.toBe(backdropFor('sun'));
    expect(backdropFor('venus')).not.toBe(backdropFor('mercury'));
    expect(backdropFor('venus').glow).toBe('#e8c96a');
  });

  it('falls back to the Sun when the name is unknown or missing', () => {
    expect(backdropFor('pluto')).toBe(backdropFor('sun'));
    expect(backdropFor(undefined)).toBe(backdropFor('sun'));
  });
});

describe('isBackdropName', () => {
  it('knows the backdrops that exist', () => {
    expect(isBackdropName('mercury')).toBe(true);
    expect(isBackdropName('pluto')).toBe(false);
  });
});
