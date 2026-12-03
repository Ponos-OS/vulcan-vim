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

export interface GoalData {
  readonly kind: string;
  readonly targets?: readonly (readonly [number, number])[];
  readonly patrols?: readonly (readonly (readonly [number, number])[])[];
}

export interface Room {
  readonly text: readonly string[];
  readonly markers: readonly string[];
}

export interface LevelData {
  readonly id: string;
  readonly introduces: readonly Key[];
  readonly lock?: readonly Key[];
  readonly text: readonly string[];
  readonly markers: readonly string[];
  readonly rooms?: readonly Room[];
  readonly timed?: boolean;
  readonly legend?: Readonly<Record<string, Npc>>;
  readonly goal: GoalData;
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
  readonly glitches: readonly Position[];
  readonly coins: readonly Position[];
  readonly npcs: ReadonlyMap<string, Position>;
}

export type LevelEvent =
  | EngineEvent
  | { readonly type: 'collected'; readonly at: Position }
  | { readonly type: 'roomChanged'; readonly room: number }
  | { readonly type: 'caught' }
  | { readonly type: 'targetReached'; readonly at: Position }
  | { readonly type: 'completed'; readonly keystrokes: number };

export interface LevelSession {
  readonly level: LevelData;
  readonly rooms: readonly Room[];
  readonly room: number;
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
