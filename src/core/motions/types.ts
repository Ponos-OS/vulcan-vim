import type { Position } from '../types.ts';

/** Inputs a motion needs to compute its destination. */
export interface MotionContext {
  readonly lines: readonly string[];
  readonly cursor: Position;
  readonly wantedCol: number;
  readonly count: number;
  /** Set when the motion is the target of an operator, which changes where some motions stop. */
  readonly forOperator?: boolean;
}

/** A cursor movement bound to a key. */
export interface Motion {
  readonly run: (context: MotionContext) => Position;
  /** Moves between lines, so it keeps `wantedCol` and walks the cells in between. */
  readonly vertical?: boolean;
  /** Sticks the cursor to the line end for later vertical motions. */
  readonly toLineEnd?: boolean;
}
