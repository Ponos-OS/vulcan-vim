import type { Position } from '../../types.ts';
import type { LevelLayout } from '../types.ts';

export function standsOnExit(layout: LevelLayout, cursor: Position): boolean {
  return layout.goal?.row === cursor.row && layout.goal.col === cursor.col;
}
