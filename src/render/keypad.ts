import type { Key, Position } from '../core/types.ts';

export interface KeypadCell extends Position {
  readonly key: Key;
}

const OFFSETS: Readonly<Record<string, Position>> = {
  k: { row: -1, col: 0 },
  j: { row: 1, col: 0 },
  h: { row: 0, col: -1 },
  l: { row: 0, col: 1 },
};

export function keypadCells(
  start: Position,
  introduced: readonly Key[],
  size: { readonly rows: number; readonly cols: number },
): KeypadCell[] {
  return introduced.flatMap((key) => {
    const offset = OFFSETS[key];
    if (!offset) {
      return [];
    }
    const row = start.row + offset.row;
    const col = start.col + offset.col;
    const inside = row >= 0 && row < size.rows && col >= 0 && col < size.cols;
    return inside ? [{ key, row, col }] : [];
  });
}
