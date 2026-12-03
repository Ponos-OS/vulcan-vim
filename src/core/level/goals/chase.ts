import { cellKey } from '../../buffer.ts';
import type { Position } from '../../types.ts';
import type { LevelEvent } from '../types.ts';
import { defineGoalRule } from './types.ts';

export const GLITCH_STEP_EVERY = 2;

interface ChaseState {
  readonly glitch: Position;
  readonly turns: number;
  readonly reached: boolean;
}

export const chase = defineGoalRule<ChaseState>({
  validate: ({ glitch, goal }) => [
    ...(glitch ? [] : ['chase needs a "!" marker']),
    ...(goal ? [] : ['chase needs a "*" marker']),
  ],
  start: ({ glitch }) => ({
    glitch: glitch as Position,
    turns: 0,
    reached: false,
  }),
  update: (goal, { layout, cursor }) => {
    const reached =
      layout.goal?.row === cursor.row && layout.goal.col === cursor.col;
    if (reached) {
      return { goal: { ...goal, reached }, events: [] };
    }

    const caught: LevelEvent[] = [{ type: 'caught' }];
    if (sameCell(goal.glitch, cursor)) {
      return { goal, events: caught };
    }

    const turns = goal.turns + 1;
    if (turns % GLITCH_STEP_EVERY !== 0) {
      return { goal: { ...goal, turns }, events: [] };
    }

    const glitch = stepToward(goal.glitch, cursor, layout.walls);
    const next = { ...goal, glitch, turns };
    return { goal: next, events: sameCell(glitch, cursor) ? caught : [] };
  },
  isComplete: (goal) => goal.reached,
  hazards: (goal) => [goal.glitch],
});

function sameCell(a: Position, b: Position): boolean {
  return a.row === b.row && a.col === b.col;
}

function stepToward(
  from: Position,
  target: Position,
  walls: readonly Position[],
): Position {
  const blocked = new Set(walls.map((wall) => cellKey(wall.row, wall.col)));
  const dRow = Math.sign(target.row - from.row);
  const dCol = Math.sign(target.col - from.col);
  const vertical = { row: from.row + dRow, col: from.col };
  const horizontal = { row: from.row, col: from.col + dCol };
  const horizontalFirst =
    Math.abs(target.col - from.col) >= Math.abs(target.row - from.row);
  const options = horizontalFirst
    ? [horizontal, vertical]
    : [vertical, horizontal];
  const open = options.find(
    (cell) =>
      !sameCell(cell, from) && !blocked.has(cellKey(cell.row, cell.col)),
  );
  return open ?? from;
}
