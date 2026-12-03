import type { Position } from '../../types.ts';
import type { GoalData, LevelEvent, LevelLayout } from '../types.ts';

export interface GoalContext {
  readonly layout: LevelLayout;
  readonly cursor: Position;
  readonly keystrokes: number;
}

export interface GoalProgress {
  readonly done: number;
  readonly total: number;
}

export interface GoalTick {
  readonly layout: LevelLayout;
  readonly cursor: Position;
}

export interface GoalRule {
  tickMs?: number;
  tick?(
    goal: unknown,
    context: GoalTick,
  ): { goal: unknown; events: LevelEvent[] };
  validate(layout: LevelLayout, data: GoalData): string[];
  start(layout: LevelLayout, data: GoalData): unknown;
  update(
    goal: unknown,
    context: GoalContext,
  ): { goal: unknown; events: LevelEvent[] };
  isComplete(goal: unknown, layout: LevelLayout): boolean;
  hazards?(goal: unknown): readonly Position[];
  targets?(goal: unknown): readonly Position[];
  progress?(goal: unknown): GoalProgress;
}

export interface TypedGoalRule<State> {
  tickMs?: number;
  tick?(goal: State, context: GoalTick): { goal: State; events: LevelEvent[] };
  validate(layout: LevelLayout, data: GoalData): string[];
  start(layout: LevelLayout, data: GoalData): State;
  update(
    goal: State,
    context: GoalContext,
  ): { goal: State; events: LevelEvent[] };
  isComplete(goal: State, layout: LevelLayout): boolean;
  hazards?(goal: State): readonly Position[];
  targets?(goal: State): readonly Position[];
  progress?(goal: State): GoalProgress;
}

export function defineGoalRule<State>(rule: TypedGoalRule<State>): GoalRule {
  return rule as GoalRule;
}
