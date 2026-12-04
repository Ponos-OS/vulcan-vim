import { describe, expect, it } from 'vitest';
import { hazardMarkup } from './hazard-sprites.ts';

describe('hazard sprites', () => {
  it('paints the body in the requested color', () => {
    const svg = hazardMarkup({ sprite: 'alien', color: '#123456' });

    expect(svg).toContain('fill="#123456"');
    expect(svg).not.toContain('#ff0000');
  });

  it('keeps the eye and mouth the same whatever the body color', () => {
    for (const color of ['#fc8181', '#4fd1c5']) {
      expect(hazardMarkup({ sprite: 'alien', color })).toContain('#87dfd6');
    }
  });

  it('stays small', () => {
    expect(
      hazardMarkup({ sprite: 'alien', color: '#fc8181' }).length,
    ).toBeLessThan(800);
  });
});
