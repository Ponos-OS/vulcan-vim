import { lastCol } from '../buffer.ts';
import type { Motion } from './types.ts';

export const down: Motion = {
  vertical: true,
  run: ({ lines, cursor, wantedCol, count }) => {
    const row = Math.min(cursor.row + count, lines.length - 1);
    return { row, col: Math.min(wantedCol, lastCol(lines, row)) };
  },
};

export const up: Motion = {
  vertical: true,
  run: ({ lines, cursor, wantedCol, count }) => {
    const row = Math.max(cursor.row - count, 0);
    return { row, col: Math.min(wantedCol, lastCol(lines, row)) };
  },
};
