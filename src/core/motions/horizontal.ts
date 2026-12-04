import { lastCol, lineLength } from '../buffer.ts';
import type { Motion } from './types.ts';

export const left: Motion = {
  run: ({ cursor, count }) => ({
    row: cursor.row,
    col: Math.max(cursor.col - count, 0),
  }),
};

export const right: Motion = {
  run: ({ lines, cursor, count, forOperator }) => ({
    row: cursor.row,
    col: Math.min(
      cursor.col + count,
      forOperator ? lineLength(lines, cursor.row) : lastCol(lines, cursor.row),
    ),
  }),
};

export const lineStart: Motion = {
  run: ({ cursor }) => ({ row: cursor.row, col: 0 }),
};

export const firstNonBlank: Motion = {
  run: ({ lines, cursor }) => {
    const line = lines[cursor.row] ?? '';
    const index = line.search(/[^ \t]/);
    const col =
      index === -1 ? Math.max(lineLength(lines, cursor.row) - 1, 0) : index;
    return { row: cursor.row, col };
  },
};

export const lineEnd: Motion = {
  toLineEnd: true,
  run: ({ lines, cursor, count }) => {
    const row = Math.min(cursor.row + count - 1, lines.length - 1);
    const reachable = count === 1 || cursor.row < lines.length - 1;
    if (!reachable) {
      return cursor;
    }
    return { row, col: lastCol(lines, row) };
  },
};
