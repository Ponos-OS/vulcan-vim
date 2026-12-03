import type {
  EngineEvent,
  EngineState,
  Key,
  Position,
  Rules,
} from '../types.ts';

export interface Npc {
  readonly name: string;
  readonly lines: readonly string[];
}

export interface LevelData {
  readonly id: string;
  readonly introduces: readonly Key[];
  readonly lock?: readonly Key[];
  readonly text: readonly string[];
  readonly markers: readonly string[];
  readonly legend?: Readonly<Record<string, Npc>>;
  readonly goal: { readonly kind: string };
  readonly par: string;
}

export interface WorldFile {
  readonly world: number;
  readonly levels: readonly LevelData[];
}

export interface LevelLayout {
  readonly start: Position;
  readonly walls: readonly Position[];
  readonly goal: Position | undefined;
  readonly coins: readonly Position[];
  readonly npcs: ReadonlyMap<string, Position>;
}

export type LevelEvent =
  | EngineEvent
  | { readonly type: 'collected'; readonly at: Position }
  | { readonly type: 'completed'; readonly keystrokes: number };

export interface LevelSession {
  readonly level: LevelData;
  readonly layout: LevelLayout;
  readonly rules: Rules;
  readonly engine: EngineState;
  readonly goal: unknown;
  readonly keystrokes: number;
  readonly status: 'playing' | 'complete';
}

export interface LevelPlayResult {
  readonly session: LevelSession;
  readonly events: readonly LevelEvent[];
}
