import { describe, expect, it } from 'vitest';

import { stars } from './stars.ts';

describe('stars', () => {
  it('gives three stars at par or better', () => {
    expect(stars(10, 10)).toBe(3);
    expect(stars(6, 10)).toBe(3);
  });

  it('gives two stars up to 1.5 times par', () => {
    expect(stars(11, 10)).toBe(2);
    expect(stars(15, 10)).toBe(2);
  });

  it('gives one star for anything slower', () => {
    expect(stars(16, 10)).toBe(1);
  });
});
