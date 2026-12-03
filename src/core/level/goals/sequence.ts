import type { Position } from '../../types.ts';
import { defineGoalRule } from './types.ts';

interface SequenceState {
  readonly targets: readonly Position[];
  readonly index: number;
}

function sameCell(a: Position, b: Position): boolean {
  return a.row === b.row && a.col === b.col;
}

export const sequence = defineGoalRule<SequenceState>({
  validate: (layout, { targets }) => {
    if (!targets || targets.length === 0) {
      return ['sequence needs a non-empty "targets" list'];
    }
    const walls = new Set(layout.walls.map(({ row, col }) => `${row},${col}`));
    const problems: string[] = [];
    targets.forEach(([row, col], index) => {
      if (
        !Number.isInteger(row) ||
        !Number.isInteger(col) ||
        row < 0 ||
        col < 0
      ) {
        problems.push(`target ${index + 1} is not a valid cell`);
      } else if (walls.has(`${row},${col}`)) {
        problems.push(`target ${index + 1} is on a wall`);
      }
      const before = targets[index - 1];
      const previous = before
        ? { row: before[0], col: before[1] }
        : layout.start;
      if (sameCell(previous, { row, col })) {
        problems.push(
          index === 0
            ? 'target 1 is on the start'
            : `targets ${index} and ${index + 1} are the same cell`,
        );
      }
    });
    return problems;
  },
  start: (_layout, { targets }) => ({
    targets: (targets ?? []).map(([row, col]) => ({ row, col })),
    index: 0,
  }),
  update: (goal, { cursor }) => {
    const current = goal.targets[goal.index];
    if (!current || !sameCell(current, cursor)) {
      return { goal, events: [] };
    }
    return {
      goal: { ...goal, index: goal.index + 1 },
      events: [{ type: 'targetReached', at: current }],
    };
  },
  isComplete: (goal) => goal.index >= goal.targets.length,
  targets: (goal) => {
    const current = goal.targets[goal.index];
    return current ? [current] : [];
  },
  progress: (goal) => ({ done: goal.index, total: goal.targets.length }),
});
