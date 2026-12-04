import { chase } from './chase.ts';
import { clear } from './clear.ts';
import { collect } from './collect.ts';
import { fall } from './fall.ts';
import { reach } from './reach.ts';
import { sequence } from './sequence.ts';
import { splitter } from './splitter.ts';
import type { GoalRule } from './types.ts';

export const GOAL_RULES: Readonly<Record<string, GoalRule>> = {
  reach,
  collect,
  chase,
  sequence,
  fall,
  splitter,
  clear,
};
