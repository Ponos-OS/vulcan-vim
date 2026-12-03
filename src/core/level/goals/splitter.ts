import { err, ok, type Result } from '../../result.ts';
import type { Position } from '../../types.ts';
import type { GoalData } from '../types.ts';
import { defineGoalRule, type BoardEdit } from './types.ts';

interface Leg {
  readonly text: readonly string[];
  readonly target: Position;
  readonly budget: number;
}

interface SplitterState {
  readonly legs: readonly Leg[];
  readonly index: number;
  readonly keys: number;
  readonly from: Position;
}

function parseLegs({ legs }: GoalData): Result<readonly Leg[]> {
  if (!Array.isArray(legs) || legs.length === 0) {
    return err(new Error('splitter needs a non-empty "legs" list'));
  }
  const parsed: Leg[] = [];
  for (const [index, entry] of legs.entries()) {
    const { text, target, budget } = (entry ?? {}) as {
      text?: unknown;
      target?: unknown;
      budget?: unknown;
    };
    const [row, col] = Array.isArray(target) ? target : [];
    if (
      !Array.isArray(text) ||
      !text.every((line) => typeof line === 'string') ||
      !Number.isInteger(row) ||
      !Number.isInteger(col) ||
      !Number.isInteger(budget) ||
      (budget as number) < 1
    ) {
      return err(
        new Error(
          `leg ${index + 1} needs "text" lines, a "target" cell and an integer "budget"`,
        ),
      );
    }
    parsed.push({
      text,
      target: { row, col },
      budget: budget as number,
    });
  }
  return ok(parsed);
}

function sameCell(a: Position, b: Position): boolean {
  return a.row === b.row && a.col === b.col;
}

function rewrite(
  lines: readonly string[],
  wanted: readonly string[],
): BoardEdit[] {
  const edits: BoardEdit[] = [];
  wanted.forEach((line, row) => {
    [...line].forEach((char, col) => {
      if (lines[row]?.[col] !== char) {
        edits.push({ at: { row, col }, char });
      }
    });
  });
  return edits;
}

function sameShape(a: readonly string[], b: readonly string[]): boolean {
  return (
    a.length === b.length &&
    a.every((line, row) => line.length === b[row]?.length)
  );
}

export const splitter = defineGoalRule<SplitterState>({
  validate: (layout, data, text = []) => {
    const legs = parseLegs(data);
    if (!legs.ok) {
      return [legs.error.message];
    }
    const problems: string[] = [];
    let before = layout.start;
    legs.value.forEach(({ text: lines, target }, index) => {
      const label = `leg ${index + 1}`;
      if (!sameShape(lines, text)) {
        problems.push(`${label} text must have the shape of the level text`);
      }
      if (lines[target.row]?.[target.col] === undefined) {
        problems.push(`${label} target is outside the board`);
      } else if (sameCell(before, target)) {
        problems.push(`${label} target is where the leg starts`);
      }
      before = target;
    });
    return problems;
  },
  start: (layout, data) => {
    const legs = parseLegs(data);
    return {
      legs: legs.ok ? legs.value : [],
      index: 0,
      keys: 0,
      from: layout.start,
    };
  },
  opening: (goal, lines) => rewrite(lines, goal.legs[0]?.text ?? lines),
  update: (goal, { lines, cursor }) => {
    const leg = goal.legs[goal.index];
    if (!leg) {
      return { goal, events: [] };
    }
    const keys = goal.keys + 1;
    if (sameCell(cursor, leg.target)) {
      const next = goal.legs[goal.index + 1];
      return {
        goal: { ...goal, index: goal.index + 1, keys: 0, from: cursor },
        events: [{ type: 'targetReached', at: leg.target }],
        edits: next ? rewrite(lines, next.text) : [],
      };
    }
    if (keys >= leg.budget) {
      return {
        goal: { ...goal, keys: 0 },
        events: [{ type: 'snapped', to: goal.from }],
        cursor: goal.from,
      };
    }
    return { goal: { ...goal, keys }, events: [] };
  },
  isComplete: (goal) => goal.index >= goal.legs.length,
  targets: (goal) => {
    const leg = goal.legs[goal.index];
    return leg ? [leg.target] : [];
  },
  progress: (goal) => ({ done: goal.index, total: goal.legs.length }),
});
