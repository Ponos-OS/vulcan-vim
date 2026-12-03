import { describe, expect, it } from 'vitest';

import { moveCursor } from './cursor.ts';

const grid = { rows: 3, cols: 4 };

describe('moveCursor', () => {
  it('moves by the given delta', () => {
    expect(moveCursor(grid, { row: 1, col: 1 }, 1, -1)).toEqual({ row: 2, col: 0 });
  });

  it('stays inside the grid', () => {
    expect(moveCursor(grid, { row: 0, col: 0 }, -1, -1)).toEqual({ row: 0, col: 0 });
    expect(moveCursor(grid, { row: 2, col: 3 }, 5, 5)).toEqual({ row: 2, col: 3 });
  });
});
