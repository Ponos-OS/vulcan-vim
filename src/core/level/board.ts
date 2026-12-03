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

export function isBlocked(engine: EngineState): boolean {
  return engine.blocked.has(cellKey(engine.cursor.row, engine.cursor.col));
}

function parseCellKey(key: string): Position {
  const [row, col] = key.split(',').map(Number);
  return { row: row as number, col: col as number };
}
