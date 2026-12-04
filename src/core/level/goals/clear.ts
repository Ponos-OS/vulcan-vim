import { err, ok, type Result } from '../../result.ts';
import type { Position } from '../../types.ts';
import type { GoalData } from '../types.ts';
import { defineGoalRule } from './types.ts';

const MOVES = ['undo', 'redo'] as const;
type Move = (typeof MOVES)[number];

interface ClearParameters {
  readonly glitch: string;
  readonly needs: readonly Move[];
  readonly forgiving: boolean;
}

interface ClearState extends ClearParameters {
  readonly used: readonly Move[];
  readonly cells: readonly Position[];
  readonly target: string;
  readonly intact: boolean;
}

function parseParameters({
  glitch,
  needs = [],
  forgiving = false,
}: GoalData): Result<ClearParameters> {
  if (typeof glitch !== 'string' || glitch.length !== 1 || glitch === ' ') {
    return err(new Error('clear needs a one-character "glitch"'));
  }
  const valid =
    Array.isArray(needs) && needs.every((move) => MOVES.includes(move as Move));
  if (!valid) {
    return err(new Error('clear "needs" may only list "undo" and "redo"'));
  }
  if (typeof forgiving !== 'boolean') {
    return err(new Error('clear "forgiving" must be a boolean'));
  }
  return ok({ glitch, needs: needs as Move[], forgiving });
}

function glitchCells(
  lines: readonly string[],
  glitch: string,
): readonly Position[] {
  return lines.flatMap((line, row) =>
    [...line].flatMap((char, col) => (char === glitch ? [{ row, col }] : [])),
  );
}

function withoutGlitch(lines: readonly string[], glitch: string): string {
  return lines
    .map((line) => line.replaceAll(glitch, '').replace(/\s+/g, ' ').trim())
    .filter((line) => line !== '')
    .join('\n');
}

export const clear = defineGoalRule<ClearState>({
  validate: (_layout, data, text = []) => {
    const parameters = parseParameters(data);
    if (!parameters.ok) {
      return [parameters.error.message];
    }
    const { glitch } = parameters.value;
    return glitchCells(text, glitch).length > 0
      ? []
      : [`clear needs at least one "${glitch}" in the text`];
  },
  start: (_layout, data, text = []) => {
    const parameters = parseParameters(data);
    const values = parameters.ok
      ? parameters.value
      : { glitch: '\0', needs: [], forgiving: false };
    return {
      ...values,
      used: [],
      cells: glitchCells(text, values.glitch),
      target: withoutGlitch(text, values.glitch),
      intact: true,
    };
  },
  update: (goal, { lines, engineEvents }) => {
    const used = engineEvents.reduce<Move[]>(
      (moves, event) =>
        event.type === 'changed' &&
        event.by !== 'edit' &&
        !moves.includes(event.by)
          ? [...moves, event.by]
          : moves,
      [...goal.used],
    );
    const intact = withoutGlitch(lines, goal.glitch) === goal.target;
    return {
      goal: {
        ...goal,
        used,
        cells: glitchCells(lines, goal.glitch),
        intact,
      },
      events: intact || goal.forgiving ? [] : [{ type: 'caught' }],
    };
  },
  isComplete: (goal) =>
    goal.cells.length === 0 &&
    goal.intact &&
    goal.needs.every((move) => goal.used.includes(move)),
  hazards: (goal) => goal.cells,
});
