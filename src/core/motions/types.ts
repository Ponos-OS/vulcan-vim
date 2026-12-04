import type { Position } from '../types.ts';

export interface MotionContext {
  readonly lines: readonly string[];
  readonly cursor: Position;
  readonly wantedCol: number;
  readonly count: number;
  readonly forOperator?: boolean;
}

export interface Motion {
  readonly run: (context: MotionContext) => Position;
  readonly vertical?: boolean;
  readonly toLineEnd?: boolean;
}
