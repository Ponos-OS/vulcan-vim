import { cellKey, lineLength } from '../buffer.ts';
import type { Position } from '../types.ts';

interface CharRange {
  readonly kind: 'chars';
  readonly from: Position;
  readonly to: Position;
}

interface LineRange {
  readonly kind: 'lines';
  readonly first: number;
  readonly last: number;
  readonly toIndent?: boolean;
}

export type Range = CharRange | LineRange;

export interface Deleted {
  readonly lines: readonly string[];
  readonly cursor: Position;
  readonly blocked: ReadonlySet<string>;
}

export function charRange(
  lines: readonly string[],
  cursor: Position,
  target: Position,
  inclusive: boolean,
): Range | undefined {
  const forward = isBefore(cursor, target);
  const from = forward ? cursor : target;
  const edge = forward ? target : cursor;
  const endCol = inclusive
    ? Math.min(edge.col + 1, lineLength(lines, edge.row))
    : edge.col;
  const to: Position = { row: edge.row, col: endCol };
  if (!inclusive && to.col === 0 && to.row > from.row) {
    return endsAtPreviousLine(lines, from, to.row - 1);
  }
  return isBefore(from, to) ? { kind: 'chars', from, to } : undefined;
}

function endsAtPreviousLine(
  lines: readonly string[],
  from: Position,
  row: number,
): Range {
  const startsInIndent = /^[ \t]*$/.test(
    (lines[from.row] ?? '').slice(0, from.col),
  );
  if (startsInIndent) {
    return { ...lineRange(from.row, row), toIndent: true };
  }
  return { kind: 'chars', from, to: { row, col: lineLength(lines, row) } };
}

export function lineRange(a: number, b: number): LineRange {
  return { kind: 'lines', first: Math.min(a, b), last: Math.max(a, b) };
}

export function touchesBlocked(
  blocked: ReadonlySet<string>,
  lines: readonly string[],
  range: Range,
): boolean {
  if (blocked.size === 0) {
    return false;
  }
  if (range.kind === 'lines') {
    return blockedRowIn(blocked, range.first, range.last);
  }
  const { from, to } = range;
  if (from.row !== to.row) {
    return blockedRowIn(blocked, from.row, to.row);
  }
  for (let row = from.row; row <= to.row; row++) {
    const start = row === from.row ? from.col : 0;
    const end = row === to.row ? to.col : lineLength(lines, row);
    for (let col = start; col < end; col++) {
      if (blocked.has(cellKey(row, col))) {
        return true;
      }
    }
  }
  return false;
}

function blockedRowIn(
  blocked: ReadonlySet<string>,
  first: number,
  last: number,
): boolean {
  return [...blocked].some((key) => {
    const row = Number(key.split(',')[0]);
    return row >= first && row <= last;
  });
}

export function deleteRange(
  lines: readonly string[],
  blocked: ReadonlySet<string>,
  range: Range,
): Deleted {
  if (range.kind === 'chars') {
    const { from, to } = range;
    const joined =
      (lines[from.row] ?? '').slice(0, from.col) +
      (lines[to.row] ?? '').slice(to.col);
    return {
      lines: [...lines.slice(0, from.row), joined, ...lines.slice(to.row + 1)],
      cursor: from,
      blocked: shiftRows(blocked, from.row + 1, to.row),
    };
  }
  const remaining = [
    ...lines.slice(0, range.first),
    ...lines.slice(range.last + 1),
  ];
  return {
    lines: remaining.length > 0 ? remaining : [''],
    cursor: { row: range.first, col: 0 },
    blocked: shiftRows(blocked, range.first, range.last),
  };
}

function shiftRows(
  blocked: ReadonlySet<string>,
  first: number,
  last: number,
): ReadonlySet<string> {
  if (blocked.size === 0 || last < first) {
    return blocked;
  }
  const removed = last - first + 1;
  const shifted = new Set<string>();
  for (const key of blocked) {
    const [row, col] = key.split(',').map(Number) as [number, number];
    if (row < first) {
      shifted.add(key);
    } else if (row > last) {
      shifted.add(cellKey(row - removed, col));
    }
  }
  return shifted;
}

function isBefore(a: Position, b: Position): boolean {
  return a.row < b.row || (a.row === b.row && a.col < b.col);
}
