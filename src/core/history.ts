import { clampToLine, lineLength } from './buffer.ts';
import type { EngineState, Position, Snapshot } from './types.ts';

export function snapshotOf(state: EngineState): Snapshot {
  return {
    lines: state.lines,
    cursor: state.cursor,
    blocked: state.blocked,
  };
}

export function recordChange(state: EngineState): EngineState['history'] {
  return { undo: [...state.history.undo, snapshotOf(state)], redo: [] };
}

export function undo(state: EngineState): EngineState | undefined {
  const previous = state.history.undo.at(-1);
  if (!previous) {
    return undefined;
  }
  return restore(state, previous, {
    undo: state.history.undo.slice(0, -1),
    redo: [...state.history.redo, snapshotOf(state)],
  });
}

export function redo(state: EngineState): EngineState | undefined {
  const next = state.history.redo.at(-1);
  if (!next) {
    return undefined;
  }
  return restore(state, next, {
    undo: [...state.history.undo, snapshotOf(state)],
    redo: state.history.redo.slice(0, -1),
  });
}

function restore(
  state: EngineState,
  target: Snapshot,
  history: EngineState['history'],
): EngineState {
  const cursor = cursorAfter(state.lines, target);
  return {
    ...state,
    lines: target.lines,
    blocked: target.blocked,
    cursor,
    wantedCol: cursor.col,
    pending: {},
    history,
  };
}

function cursorAfter(current: readonly string[], target: Snapshot): Position {
  const top = firstDifferingRow(current, target.lines);
  const row = Math.min(top, target.lines.length - 1);
  const col =
    target.cursor.row === row
      ? target.cursor.col
      : firstNonBlankCol(target.lines, row);
  return clampToLine(target.lines, { row, col });
}

function firstDifferingRow(a: readonly string[], b: readonly string[]): number {
  const shared = Math.min(a.length, b.length);
  for (let row = 0; row < shared; row++) {
    if (a[row] !== b[row]) {
      return row;
    }
  }
  return shared;
}

export function firstNonBlankCol(
  lines: readonly string[],
  row: number,
): number {
  const index = (lines[row] ?? '').search(/[^ \t]/);
  return index === -1 ? Math.max(lineLength(lines, row) - 1, 0) : index;
}
