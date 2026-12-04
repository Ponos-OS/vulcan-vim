import { cellKey } from '../buffer.ts';
import type { EngineState, Position } from '../types.ts';
import type { BoardEdit } from './goals/types.ts';
import type { LevelLayout } from './types.ts';

export interface Board {
  readonly engine: EngineState;
  readonly layout: LevelLayout;
  readonly changed: readonly Position[];
}

export function applyEdits(
  engine: EngineState,
  layout: LevelLayout,
  edits: readonly BoardEdit[] = [],
): Board {
  const lines = [...engine.lines];
  const blocked = new Set(engine.blocked);
  const changed: Position[] = [];

  for (const { at, char, wall } of edits) {
    const line = lines[at.row];
    if (line === undefined || at.col < 0 || at.col >= line.length) {
      continue;
    }
    if (char !== undefined) {
      lines[at.row] = line.slice(0, at.col) + char + line.slice(at.col + 1);
    }
    if (wall === true) {
      blocked.add(cellKey(at.row, at.col));
    } else if (wall === false) {
      blocked.delete(cellKey(at.row, at.col));
    }
    changed.push(at);
  }

  if (changed.length === 0) {
    return { engine, layout, changed };
  }
  return {
    engine: { ...engine, lines, blocked },
    layout: { ...layout, walls: [...blocked].map(parseCellKey) },
    changed,
  };
}

export function diffCells(
  before: readonly string[],
  after: readonly string[],
): Position[] {
  const cells: Position[] = [];
  const rows = Math.max(before.length, after.length);
  for (let row = 0; row < rows; row++) {
    const [was, is] = [before[row] ?? '', after[row] ?? ''];
    if (was === is) {
      continue;
    }
    const cols = Math.max(was.length, is.length);
    for (let col = 0; col < cols; col++) {
      if (was[col] !== is[col]) {
        cells.push({ row, col });
      }
    }
  }
  return cells;
}

export function withWalls(
  engine: EngineState,
  layout: LevelLayout,
): LevelLayout {
  return { ...layout, walls: [...engine.blocked].map(parseCellKey) };
}

export function isBlocked(engine: EngineState): boolean {
  return engine.blocked.has(cellKey(engine.cursor.row, engine.cursor.col));
}

function parseCellKey(key: string): Position {
  const [row, col] = key.split(',').map(Number);
  return { row: row as number, col: col as number };
}
