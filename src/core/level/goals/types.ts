import type { Position } from '../../types.ts';
import type { EngineEvent } from '../../types.ts';
import type {
  GoalData,
  HazardStyle,
  LevelEvent,
  LevelLayout,
} from '../types.ts';

export interface BoardEdit {
  readonly at: Position;
  readonly char?: string;
  readonly wall?: boolean;
}

export interface GoalResult<State> {
  goal: State;
  events: LevelEvent[];
  edits?: readonly BoardEdit[];
  cursor?: Position;
}

export interface GoalContext {
  readonly layout: LevelLayout;
  readonly lines: readonly string[];
  readonly cursor: Position;
  readonly keystrokes: number;
  readonly engineEvents: readonly EngineEvent[];
}

export interface GoalProgress {
  readonly done: number;
  readonly total: number;
}

export interface GoalTick {
  readonly layout: LevelLayout;
  readonly lines: readonly string[];
  readonly cursor: Position;
}

export interface GoalRule {
  tickMs?: number;
  tick?(goal: unknown, context: GoalTick): GoalResult<unknown>;
  validate(
    layout: LevelLayout,
    data: GoalData,
    text?: readonly string[],
  ): string[];
  start(layout: LevelLayout, data: GoalData, text?: readonly string[]): unknown;
  opening?(goal: unknown, lines: readonly string[]): readonly BoardEdit[];
  update(goal: unknown, context: GoalContext): GoalResult<unknown>;
  isComplete(goal: unknown, layout: LevelLayout): boolean;
  hazards?(goal: unknown): readonly Position[];
  hazardStyles?(goal: unknown): readonly (HazardStyle | undefined)[];
  targets?(goal: unknown): readonly Position[];
  progress?(goal: unknown): GoalProgress;
}

export interface TypedGoalRule<State> {
  tickMs?: number;
  tick?(goal: State, context: GoalTick): GoalResult<State>;
  validate(
    layout: LevelLayout,
    data: GoalData,
    text?: readonly string[],
  ): string[];
  start(layout: LevelLayout, data: GoalData, text?: readonly string[]): State;
  opening?(goal: State, lines: readonly string[]): readonly BoardEdit[];
  update(goal: State, context: GoalContext): GoalResult<State>;
  isComplete(goal: State, layout: LevelLayout): boolean;
  hazards?(goal: State): readonly Position[];
  hazardStyles?(goal: State): readonly (HazardStyle | undefined)[];
  targets?(goal: State): readonly Position[];
  progress?(goal: State): GoalProgress;
}

export function defineGoalRule<State>(rule: TypedGoalRule<State>): GoalRule {
  return rule as GoalRule;
}
