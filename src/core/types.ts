export type Key = string;

export interface Position {
  readonly row: number;
  readonly col: number;
}

export type Mode = 'normal';

export type FindKind = 'f' | 'F' | 't' | 'T';

export interface FindSearch {
  readonly kind: FindKind;
  readonly char: string;
}

export interface Pending {
  readonly count?: number;
  readonly awaiting?: 'g' | FindKind;
  readonly operator?: 'd';
  readonly operatorCount?: number;
  readonly keys?: readonly Key[];
}

export interface Snapshot {
  readonly lines: readonly string[];
  readonly cursor: Position;
  readonly blocked: ReadonlySet<string>;
}

export interface History {
  readonly undo: readonly Snapshot[];
  readonly redo: readonly Snapshot[];
}

export interface EngineState {
  readonly lines: readonly string[];
  readonly cursor: Position;
  readonly wantedCol: number;
  readonly blocked: ReadonlySet<string>;
  readonly mode: Mode;
  readonly pending: Pending;
  readonly lastFind: FindSearch | undefined;
  readonly lastChange: readonly Key[] | undefined;
  readonly history: History;
}

export interface Rules {
  readonly allowedKeys: ReadonlySet<Key>;
}

export type EngineEvent =
  | { readonly type: 'moved'; readonly from: Position; readonly to: Position }
  | { readonly type: 'bumped'; readonly at: Position }
  | { readonly type: 'changed'; readonly by: 'edit' | 'undo' | 'redo' }
  | { readonly type: 'locked'; readonly key: Key }
  | { readonly type: 'invalid'; readonly key: Key };

export interface StepResult {
  readonly state: EngineState;
  readonly events: readonly EngineEvent[];
}
