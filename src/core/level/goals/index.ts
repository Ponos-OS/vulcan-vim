import { chase } from './chase.ts';
import { collect } from './collect.ts';
import { reach } from './reach.ts';
import { sequence } from './sequence.ts';
import type { GoalRule } from './types.ts';

export const GOAL_RULES: Readonly<Record<string, GoalRule>> = {
  reach,
  collect,
  chase,
  sequence,
};
