import type { Position } from './types.ts';

export function cellKey(row: number, col: number): string {
  return `${row},${col}`;
}

export function lineLength(lines: readonly string[], row: number): number {
  return lines[row]?.length ?? 0;
}

export function lastCol(lines: readonly string[], row: number): number {
  return Math.max(lineLength(lines, row) - 1, 0);
}

export function clampToLine(
  lines: readonly string[],
  { row, col }: Position,
): Position {
  const safeRow = Math.min(Math.max(row, 0), lines.length - 1);
  return {
    row: safeRow,
    col: Math.min(Math.max(col, 0), lastCol(lines, safeRow)),
  };
}

const WORD_CHAR = /[\p{L}\p{N}_]/u;

export function charClass(
  char: string | undefined,
  bigWord: boolean,
): 0 | 1 | 2 {
  if (char === undefined || char === ' ' || char === '\t') {
    return 0;
  }
  if (bigWord) {
    return 1;
  }
  return WORD_CHAR.test(char) ? 2 : 1;
}
