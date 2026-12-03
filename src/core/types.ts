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
}

export interface EngineState {
  readonly lines: readonly string[];
  readonly cursor: Position;
  readonly wantedCol: number;
  readonly blocked: ReadonlySet<string>;
  readonly mode: Mode;
  readonly pending: Pending;
  readonly lastFind: FindSearch | undefined;
}

export interface Rules {
  readonly allowedKeys: ReadonlySet<Key>;
}

export type EngineEvent =
  | { readonly type: 'moved'; readonly from: Position; readonly to: Position }
  | { readonly type: 'bumped'; readonly at: Position }
  | { readonly type: 'locked'; readonly key: Key }
  | { readonly type: 'invalid'; readonly key: Key };

export interface StepResult {
  readonly state: EngineState;
  readonly events: readonly EngineEvent[];
}
