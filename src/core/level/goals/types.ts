import type { Position } from '../../types.ts';
import type { LevelEvent, LevelLayout } from '../types.ts';

export interface GoalContext {
  readonly layout: LevelLayout;
  readonly cursor: Position;
  readonly keystrokes: number;
}

export interface GoalRule {
  validate(layout: LevelLayout): string[];
  start(layout: LevelLayout): unknown;
  update(
    goal: unknown,
    context: GoalContext,
  ): { goal: unknown; events: LevelEvent[] };
  isComplete(goal: unknown, layout: LevelLayout): boolean;
  hazards?(goal: unknown): readonly Position[];
}

export interface TypedGoalRule<State> {
  validate(layout: LevelLayout): string[];
  start(layout: LevelLayout): State;
  update(
    goal: State,
    context: GoalContext,
  ): { goal: State; events: LevelEvent[] };
  isComplete(goal: State, layout: LevelLayout): boolean;
  hazards?(goal: State): readonly Position[];
}

export function defineGoalRule<State>(rule: TypedGoalRule<State>): GoalRule {
  return rule as GoalRule;
}
