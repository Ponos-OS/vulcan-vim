import { defineGoalRule } from './types.ts';

interface ReachState {
  readonly reached: boolean;
}

export const reach = defineGoalRule<ReachState>({
  validate: ({ goal }) => (goal ? [] : ['reach needs a "*" marker']),
  start: () => ({ reached: false }),
  update: (goal, { layout, cursor }) => ({
    goal: {
      reached:
        goal.reached ||
        (layout.goal?.row === cursor.row && layout.goal.col === cursor.col),
    },
    events: [],
  }),
  isComplete: (goal) => goal.reached,
});
