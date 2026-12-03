import { err, ok, type Result } from '../../result.ts';
import type { GoalData } from '../types.ts';
import { standsOnExit } from './exit.ts';
import { defineGoalRule, type BoardEdit } from './types.ts';

interface FallParameters {
  readonly speed: number;
  readonly grace: number;
}

interface FallState extends FallParameters {
  readonly keys: number;
  readonly reached: boolean;
}

function parseParameters({
  speed,
  grace = 0,
}: GoalData): Result<FallParameters> {
  if (!Number.isInteger(speed) || (speed as number) < 1) {
    return err(new Error('fall needs a positive integer "speed"'));
  }
  if (!Number.isInteger(grace) || (grace as number) < 0) {
    return err(new Error('fall "grace" must be a non-negative integer'));
  }
  return ok({ speed: speed as number, grace: grace as number });
}

export const fall = defineGoalRule<FallState>({
  validate: ({ goal }, data) => {
    const parameters = parseParameters(data);
    return [
      ...(parameters.ok ? [] : [parameters.error.message]),
      ...(goal ? [] : ['fall needs a "*" marker']),
    ];
  },
  start: (_layout, data) => {
    const parameters = parseParameters(data);
    return {
      ...(parameters.ok ? parameters.value : { speed: 0, grace: 0 }),
      keys: 0,
      reached: false,
    };
  },
  update: (goal, { layout, lines, cursor, engineEvents }) => {
    const keys = goal.keys + 1;
    if (standsOnExit(layout, cursor)) {
      return { goal: { ...goal, keys, reached: true }, events: [] };
    }
    const stuck = engineEvents.some((event) => event.type === 'bumped');
    if (stuck && layout.walls.length > 0) {
      return { goal: { ...goal, keys }, events: [{ type: 'caught' }] };
    }
    const edits: BoardEdit[] = [];
    const front = Math.max(keys - goal.grace, 0) * goal.speed;
    for (let col = front - goal.speed; col < front; col++) {
      lines.forEach((line, row) => {
        if (col < line.length && line.trim() !== '') {
          edits.push({ at: { row, col }, wall: true });
        }
      });
    }
    return { goal: { ...goal, keys }, events: [], edits };
  },
  isComplete: (goal) => goal.reached,
});
