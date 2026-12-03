import { describe, expect, it } from 'vitest';

import { counterText, keycapLabel, starsText } from './format.ts';

describe('keycapLabel', () => {
  it('names the keys that have no visible character', () => {
    expect(keycapLabel(' ')).toBe('Space');
    expect(keycapLabel('Esc')).toBe('Esc');
  });

  it('shows plain keys as they are', () => {
    expect(keycapLabel('w')).toBe('w');
    expect(keycapLabel('Ctrl-d')).toBe('Ctrl-d');
  });

  it('is empty before any key', () => {
    expect(keycapLabel(undefined)).toBe('');
  });
});

describe('counterText', () => {
  it('shows keystrokes against par', () => {
    expect(counterText(7, 8)).toBe('7 / 8');
  });
});

describe('starsText', () => {
  it('fills the earned stars', () => {
    expect(starsText(2)).toBe('★★☆');
    expect(starsText(0)).toBe('☆☆☆');
  });
});
