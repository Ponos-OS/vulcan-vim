import { cellKey } from '../../buffer.ts';
import type { LevelEvent } from '../types.ts';
import { defineGoalRule } from './types.ts';

interface CollectState {
  readonly collected: ReadonlySet<string>;
  readonly reachedGoal: boolean;
}

export const collect = defineGoalRule<CollectState>({
  validate: ({ coins }) =>
    coins.length > 0 ? [] : ['collect needs at least one "o" marker'],
  start: () => ({ collected: new Set(), reachedGoal: false }),
  update: (goal, { layout, cursor }) => {
    const here = cellKey(cursor.row, cursor.col);
    const isCoin = layout.coins.some(
      (coin) => cellKey(coin.row, coin.col) === here,
    );
    const events: LevelEvent[] = [];
    let collected = goal.collected;
    if (isCoin && !collected.has(here)) {
      collected = new Set(collected).add(here);
      events.push({ type: 'collected', at: cursor });
    }
    const gotAll = collected.size === layout.coins.length;
    const onGoal =
      layout.goal !== undefined &&
      cellKey(layout.goal.row, layout.goal.col) === here;
    return {
      goal: { collected, reachedGoal: goal.reachedGoal || (gotAll && onGoal) },
      events,
    };
  },
  isComplete: (goal, layout) =>
    goal.collected.size === layout.coins.length &&
    (!layout.goal || goal.reachedGoal),
});
