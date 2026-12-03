import { describe, expect, it } from 'vitest';

import { createQualityController } from './quality.ts';

function feed(
  quality: ReturnType<typeof createQualityController>,
  ms: number,
  n: number,
) {
  for (let i = 0; i < n; i++) {
    quality.record(ms);
  }
}

describe('quality controller', () => {
  it('keeps embers while frames are within budget', () => {
    const quality = createQualityController(20, 10);

    feed(quality, 16.7, 100);

    expect(quality.embersEnabled).toBe(true);
  });

  it('waits for a full window before judging', () => {
    const quality = createQualityController(20, 10);

    feed(quality, 50, 9);

    expect(quality.embersEnabled).toBe(true);
  });

  it('drops embers when the average stays over budget', () => {
    const quality = createQualityController(20, 10);

    feed(quality, 30, 10);

    expect(quality.embersEnabled).toBe(false);
  });

  it('ignores a single slow frame', () => {
    const quality = createQualityController(20, 10);

    feed(quality, 16, 9);
    quality.record(40);
    feed(quality, 16, 10);

    expect(quality.embersEnabled).toBe(true);
  });
});
