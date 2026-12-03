import { describe, expect, it } from 'vitest';

import { cellSizeFor, fitFontPx, measureFontRatios } from './metrics.ts';

const ratios = { advance: 0.6, lineHeight: 1.4 };
const options = { min: 10, max: 40, fill: 0.5 };

describe('cellSizeFor', () => {
  it('rounds to whole pixels', () => {
    expect(cellSizeFor(20, ratios)).toEqual({ width: 12, height: 28 });
    expect(cellSizeFor(15, ratios)).toEqual({ width: 9, height: 21 });
  });
});

describe('fitFontPx', () => {
  it('uses the biggest font when the room is small', () => {
    expect(
      fitFontPx(
        { cols: 5, rows: 2 },
        { width: 1000, height: 800 },
        ratios,
        options,
      ),
    ).toBe(40);
  });

  it('shrinks the font until the room fits the allowed share of the area', () => {
    const fontPx = fitFontPx(
      { cols: 40, rows: 10 },
      { width: 800, height: 600 },
      ratios,
      options,
    );
    const cell = cellSizeFor(fontPx, ratios);

    expect(fontPx).toBeLessThan(40);
    expect(40 * cell.width).toBeLessThanOrEqual(800 * 0.5);
    const bigger = cellSizeFor(fontPx + 1, ratios);
    expect(
      40 * bigger.width > 800 * 0.5 || 10 * bigger.height > 600 * 0.5,
    ).toBe(true);
  });

  it('never goes below the minimum', () => {
    expect(
      fitFontPx(
        { cols: 500, rows: 500 },
        { width: 100, height: 100 },
        ratios,
        options,
      ),
    ).toBe(10);
  });
});

describe('measureFontRatios', () => {
  it('derives the advance ratio from the measured width of M', () => {
    const ctx = { font: '', measureText: () => ({ width: 61 }) };

    expect(measureFontRatios(ctx, 'monospace').advance).toBeCloseTo(0.61);
    expect(ctx.font).toBe('100px monospace');
  });
});
