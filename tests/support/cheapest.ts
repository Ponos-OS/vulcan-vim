import { createState, step } from '../../src/core/engine.ts';
import type { Position } from '../../src/core/types.ts';

const ALLOWED = new Set([
  'h',
  'j',
  'k',
  'l',
  'w',
  'b',
  'e',
  'ge',
  'W',
  'B',
  'E',
]);
const ACTIONS = [
  ['h'],
  ['j'],
  ['k'],
  ['l'],
  ['w'],
  ['b'],
  ['e'],
  ['g', 'e'],
  ['W'],
  ['B'],
  ['E'],
];

export const MOTIONS = ['w', 'W', 'e', 'E', 'b', 'B', 'ge'] as const;

export function cheapest(
  lines: readonly string[],
  from: Position,
  target: Position,
  banned?: string,
  limit = 8,
): number | undefined {
  const rules = { allowedKeys: ALLOWED };
  const buckets = Array.from(
    { length: limit + 1 },
    () => [] as ReturnType<typeof createState>[],
  );
  buckets[0]?.push(createState(lines, { cursor: from }));
  const seen = new Set<string>();
  for (let cost = 0; cost <= limit; cost++) {
    for (const state of buckets[cost] ?? []) {
      if (state.cursor.row === target.row && state.cursor.col === target.col) {
        return cost;
      }
      for (const action of ACTIONS) {
        const next = cost + action.length;
        if (action.join('') === banned || next > limit) {
          continue;
        }
        const moved = action.reduce(
          (current, key) => step(current, key, rules).state,
          state,
        );
        const id = `${moved.cursor.row},${moved.cursor.col},${moved.wantedCol}`;
        if (!seen.has(id)) {
          seen.add(id);
          buckets[next]?.push(moved);
        }
      }
    }
  }
  return undefined;
}
