import type { Animator, Point } from './anim/animator.ts';
import { cellKey } from './core/buffer.ts';
import { play, startLevel } from './core/level/play.ts';
import { parseKeys } from './core/level/keys.ts';
import type {
  LevelData,
  LevelLayout,
  LevelSession,
  Npc,
} from './core/level/types.ts';
import { allowedKeys } from './core/level/unlocks.ts';
import type { Key, Position } from './core/types.ts';

export const NEXT_LEVEL_DELAY_MS = 800;

const BUMP_DIRECTIONS: Readonly<Record<string, Point>> = {
  h: { x: -1, y: 0 },
  b: { x: -1, y: 0 },
  B: { x: -1, y: 0 },
  '0': { x: -1, y: 0 },
  '^': { x: -1, y: 0 },
  j: { x: 0, y: 1 },
  k: { x: 0, y: -1 },
};
const RIGHT: Point = { x: 1, y: 0 };

export function bumpDirection(key: Key): Point {
  return BUMP_DIRECTIONS[key] ?? RIGHT;
}

export interface GameView {
  readonly levelId: string;
  readonly keystrokes: number;
  readonly par: number;
  readonly lastKey: Key | undefined;
  readonly lastKeyLocked: boolean;
  readonly dialogue: Npc | undefined;
  readonly status: 'playing' | 'complete' | 'finished';
}

export interface GameListener {
  levelStarted(level: LevelData): void;
  levelCompleted(level: LevelData, keystrokes: number): void;
  changed(): void;
}

export interface Game {
  readonly level: LevelData;
  readonly layout: LevelLayout;
  readonly collected: ReadonlySet<string>;
  readonly lastInputAt: number;
  readonly view: GameView;
  allows(key: Key): boolean;
  handleKey(key: Key, now: number): void;
  goTo(levelId: string): void;
}

export interface GameDeps {
  readonly levels: readonly LevelData[];
  readonly renderer: {
    setLevel(level: LevelData, layout: LevelLayout): void;
  };
  readonly animator: Animator;
  readonly startAt?: string;
  readonly listener?: GameListener;
  now(): number;
  later(callback: () => void, ms: number): void;
  wake(): void;
}

export function createGame(deps: GameDeps): Game {
  const { levels, renderer, animator } = deps;
  const listener = deps.listener;
  let levelIndex = 0;
  let session: LevelSession;
  let collected = new Set<string>();
  let lastInputAt = deps.now();
  let lastKey: Key | undefined;
  let lastKeyLocked = false;
  let dialogue: Npc | undefined;
  let finished = false;
  let epoch = 0;

  function begin(index: number): void {
    levelIndex = index;
    epoch++;
    const level = levels[levelIndex] as LevelData;
    session = startLevel(level, allowedKeys(levels, levelIndex));
    collected = new Set();
    lastKey = undefined;
    lastKeyLocked = false;
    dialogue = undefined;
    finished = false;
    lastInputAt = deps.now();
    animator.reset({
      x: session.layout.start.col,
      y: session.layout.start.row,
    });
    renderer.setLevel(level, session.layout);
    listener?.levelStarted(level);
    listener?.changed();
    deps.wake();
  }

  function npcAt(cursor: Position): Npc | undefined {
    for (const [letter, at] of session.layout.npcs) {
      if (at.row === cursor.row && at.col === cursor.col)
        return session.level.legend?.[letter];
    }
    return undefined;
  }

  const startIndex = levels.findIndex((level) => level.id === deps.startAt);
  begin(Math.max(startIndex, 0));

  function advance(): void {
    const completedEpoch = epoch;
    if (levelIndex + 1 >= levels.length) {
      finished = true;
      return;
    }
    deps.later(() => {
      if (epoch === completedEpoch) begin(levelIndex + 1);
    }, NEXT_LEVEL_DELAY_MS);
  }

  return {
    get level() {
      return session.level;
    },
    get layout() {
      return session.layout;
    },
    get collected() {
      return collected;
    },
    get lastInputAt() {
      return lastInputAt;
    },
    get view(): GameView {
      return {
        levelId: session.level.id,
        keystrokes: session.keystrokes,
        par: parseKeys(session.level.par).length,
        lastKey,
        lastKeyLocked,
        dialogue,
        status: finished ? 'finished' : session.status,
      };
    },
    goTo(levelId) {
      const index = levels.findIndex((level) => level.id === levelId);
      if (index >= 0) begin(index);
    },
    allows: (key) => session.rules.allowedKeys.has(key),
    handleKey(key, now) {
      lastInputAt = now;
      if (dialogue) {
        dialogue = undefined;
        listener?.changed();
        deps.wake();
        return;
      }
      const result = play(session, key);
      session = result.session;
      lastKey = key;
      lastKeyLocked = result.events.some((event) => event.type === 'locked');
      for (const event of result.events) {
        if (event.type === 'moved') {
          animator.moveTo({ x: event.to.col, y: event.to.row }, now);
          dialogue = npcAt(event.to) ?? dialogue;
        } else if (event.type === 'bumped') {
          animator.bump(bumpDirection(key), now);
        } else if (event.type === 'collected') {
          collected.add(cellKey(event.at.row, event.at.col));
          animator.pop({ x: event.at.col, y: event.at.row }, now);
        } else if (event.type === 'completed') {
          listener?.levelCompleted(session.level, event.keystrokes);
          advance();
        }
      }
      listener?.changed();
      deps.wake();
    },
  };
}
