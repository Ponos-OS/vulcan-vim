import type { Animator, Point } from './anim/animator.ts';
import { cellKey } from './core/buffer.ts';
import { play, startLevel } from './core/level/play.ts';
import type {
  LevelData,
  LevelLayout,
  LevelSession,
} from './core/level/types.ts';
import { allowedKeys } from './core/level/unlocks.ts';
import type { Key } from './core/types.ts';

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

export interface Game {
  readonly level: LevelData;
  readonly layout: LevelLayout;
  readonly collected: ReadonlySet<string>;
  readonly lastInputAt: number;
  allows(key: Key): boolean;
  handleKey(key: Key, now: number): void;
}

export interface GameDeps {
  readonly levels: readonly LevelData[];
  readonly renderer: {
    setLevel(level: LevelData, layout: LevelLayout): void;
  };
  readonly animator: Animator;
  now(): number;
  later(callback: () => void, ms: number): void;
  wake(): void;
}

export function createGame(deps: GameDeps): Game {
  const { levels, renderer, animator } = deps;
  let levelIndex = 0;
  let session: LevelSession;
  let collected = new Set<string>();
  let lastInputAt = deps.now();

  function begin(index: number): void {
    levelIndex = index % levels.length;
    const level = levels[levelIndex] as LevelData;
    session = startLevel(level, allowedKeys(levels, levelIndex));
    collected = new Set();
    lastInputAt = deps.now();
    animator.reset({
      x: session.layout.start.col,
      y: session.layout.start.row,
    });
    renderer.setLevel(level, session.layout);
    deps.wake();
  }

  begin(0);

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
    allows: (key) => session.rules.allowedKeys.has(key),
    handleKey(key, now) {
      lastInputAt = now;
      const result = play(session, key);
      session = result.session;
      for (const event of result.events) {
        if (event.type === 'moved') {
          animator.moveTo({ x: event.to.col, y: event.to.row }, now);
        } else if (event.type === 'bumped') {
          animator.bump(bumpDirection(key), now);
        } else if (event.type === 'collected') {
          collected.add(cellKey(event.at.row, event.at.col));
          animator.pop({ x: event.at.col, y: event.at.row }, now);
        } else if (event.type === 'completed') {
          deps.later(() => begin(levelIndex + 1), NEXT_LEVEL_DELAY_MS);
        }
      }
      deps.wake();
    },
  };
}
