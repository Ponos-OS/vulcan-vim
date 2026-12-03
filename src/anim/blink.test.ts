import { describe, expect, it } from 'vitest';

import { BLINK_MS, cursorVisible, msToNextBlinkEdge } from './blink.ts';

describe('cursor blink', () => {
  it('is visible right after input', () => {
    expect(cursorVisible(1000, 1000)).toBe(true);
  });

  it('toggles every blink period', () => {
    expect(cursorVisible(1000 + BLINK_MS - 1, 1000)).toBe(true);
    expect(cursorVisible(1000 + BLINK_MS, 1000)).toBe(false);
    expect(cursorVisible(1000 + 2 * BLINK_MS, 1000)).toBe(true);
  });

  it('restarts the cycle on every input', () => {
    expect(cursorVisible(1000 + BLINK_MS, 1000 + BLINK_MS)).toBe(true);
  });

  it('reports the time to the next edge', () => {
    expect(msToNextBlinkEdge(1000, 1000)).toBe(BLINK_MS);
    expect(msToNextBlinkEdge(1000 + 130, 1000)).toBe(BLINK_MS - 130);
  });
});
