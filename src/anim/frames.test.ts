import { describe, expect, it } from 'vitest';

import { frameIndex } from './frames.ts';

describe('frameIndex', () => {
  it('advances with elapsed time', () => {
    expect(frameIndex(250, 100, 4)).toBe(2);
  });

  it('wraps around the frame count', () => {
    expect(frameIndex(450, 100, 4)).toBe(0);
  });
});
