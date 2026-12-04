export type Key = string;

/** Zero-based line and column of a cell in the buffer. */
export interface Position {
  readonly row: number;
  readonly col: number;
}

export type Mode = 'normal';

export type FindKind = 'f' | 'F' | 't' | 'T';

/** The last `f`/`F`/`t`/`T` search, kept so `;` and `,` can repeat it. */
export interface FindSearch {
  readonly kind: FindKind;
  readonly char: string;
}

/** Partially typed command, waiting for more keys before it can run. */
export interface Pending {
  /** Count typed so far, before the command it applies to. */
  readonly count?: number;
  /** Key class the next key completes: a `g` motion or a find target. */
  readonly awaiting?: 'g' | FindKind;
  readonly operator?: 'd';
  /** Count typed before the operator, multiplied with the motion count. */
  readonly operatorCount?: number;
  /** Every key of the command so far, recorded for `.` repeat. */
  readonly keys?: readonly Key[];
}

/** Buffer state restored by undo and redo. */
export interface Snapshot {
  readonly lines: readonly string[];
  readonly cursor: Position;
  /** Cells the cursor cannot cross or delete, as `cellKey` strings. */
  readonly blocked: ReadonlySet<string>;
}

/** Undo and redo stacks, most recent snapshot last. */
export interface History {
  readonly undo: readonly Snapshot[];
  readonly redo: readonly Snapshot[];
}

/** Complete, immutable state of the vim engine; `step` returns a new one. */
export interface EngineState {
  readonly lines: readonly string[];
  readonly cursor: Position;
  /** Column vertical motions try to return to; infinite after `$`. */
  readonly wantedCol: number;
  readonly blocked: ReadonlySet<string>;
  readonly mode: Mode;
  readonly pending: Pending;
  readonly lastFind: FindSearch | undefined;
  /** Keys of the last edit, replayed by `.`. */
  readonly lastChange: readonly Key[] | undefined;
  readonly history: History;
}

/** Level restrictions applied to each key press. */
export interface Rules {
  readonly allowedKeys: ReadonlySet<Key>;
}

export type EngineEvent =
  | { readonly type: 'moved'; readonly from: Position; readonly to: Position }
  | { readonly type: 'bumped'; readonly at: Position }
  | { readonly type: 'changed'; readonly by: 'edit' | 'undo' | 'redo' }
  | { readonly type: 'locked'; readonly key: Key }
  | { readonly type: 'invalid'; readonly key: Key };

/** What a key press produced: the next state and what happened. */
export interface StepResult {
  readonly state: EngineState;
  readonly events: readonly EngineEvent[];
}
