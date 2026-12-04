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

  it('gives Earth a blue sky', () => {
    expect(backdropFor('earth')).not.toBe(backdropFor('venus'));
    expect(backdropFor('earth').glow).toBe('#4a9fd8');
  });

  it('falls back to the Sun when the name is unknown or missing', () => {
    expect(backdropFor('pluto')).toBe(backdropFor('sun'));
    expect(backdropFor(undefined)).toBe(backdropFor('sun'));
  });
});

describe('isBackdropName', () => {
  it('knows the backdrops that exist', () => {
    expect(isBackdropName('mercury')).toBe(true);
    expect(isBackdropName('earth')).toBe(true);
    expect(isBackdropName('pluto')).toBe(false);
  });
});
