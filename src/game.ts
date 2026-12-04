import type { Animator, Point } from './anim/animator.ts';
import { cellKey } from './core/buffer.ts';
import {
  hazardsOf,
  hazardStylesOf,
  play,
  progressOf,
  startLevel,
  targetsOf,
  tick,
  tickIntervalOf,
} from './core/level/play.ts';
import { parseKeys } from './core/level/keys.ts';
import type {
  LevelData,
  LevelLayout,
  LevelSession,
  HazardStyle,
  Npc,
  Room,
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
  readonly caught: boolean;
  readonly snapped: boolean;
  readonly progress:
    | { readonly done: number; readonly total: number }
    | undefined;
  readonly room:
    | { readonly number: number; readonly total: number }
    | undefined;
  readonly elapsedMs: number | undefined;
  readonly status: 'playing' | 'complete' | 'finished';
}

export interface GameListener {
  levelStarted(level: LevelData): void;
  levelCompleted(
    level: LevelData,
    keystrokes: number,
    elapsedMs: number | undefined,
  ): void;
  changed(): void;
}

export interface Game {
  readonly level: LevelData;
  readonly layout: LevelLayout;
  readonly collected: ReadonlySet<string>;
  readonly hazards: readonly Position[];
  readonly hazardStyles: readonly (HazardStyle | undefined)[];
  readonly targets: readonly Position[];
  readonly lastInputAt: number;
  readonly view: GameView;
  allows(key: Key): boolean;
  handleKey(key: Key, now: number): void;
  tick(now: number): void;
  nextTickIn(now: number): number | undefined;
  goTo(levelId: string): void;
}

export interface GameDeps {
  readonly levels: readonly LevelData[];
  readonly renderer: {
    setLevel(
      room: Pick<Room, 'text'> & Pick<LevelData, 'legend'>,
      layout: LevelLayout,
      backdrop: string | undefined,
      introduced: readonly Key[],
    ): void;
  };
  readonly animator: Animator;
  readonly startAt?: string;
  readonly listener?: GameListener;
  now(): number;
  later(callback: () => void, ms: number): void;
  wake(): void;
}

function stageText({ engine, rooms, room }: LevelSession): string[] {
  const { text } = rooms[room] as Room;
  const cols = Math.max(...text.map((line) => line.length), 0);
  const padded = engine.lines.map((line, row) =>
    row === 0 ? line.padEnd(cols) : line,
  );
  return [
    ...padded,
    ...Array<string>(Math.max(text.length - padded.length, 0)).fill(''),
  ];
}

function parKeystrokes(par: string): number {
  const keys = parseKeys(par);
  return keys.ok ? keys.value.length : 0;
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
  let caught = false;
  let snapped = false;
  let startedAt: number | undefined;
  let finishedAt: number | undefined;
  let finished = false;
  let epoch = 0;
  let nextTickAt: number | undefined;

  function begin(index: number): void {
    levelIndex = index;
    epoch++;
    const level = levels[levelIndex] as LevelData;
    session = startLevel(level, allowedKeys(levels, levelIndex));
    collected = new Set();
    lastKey = undefined;
    lastKeyLocked = false;
    dialogue = undefined;
    caught = false;
    snapped = false;
    startedAt = undefined;
    finishedAt = undefined;
    finished = false;
    nextTickAt = undefined;
    lastInputAt = deps.now();
    animator.reset({
      x: session.layout.start.col,
      y: session.layout.start.row,
    });
    redrawBoard();
    listener?.levelStarted(level);
    listener?.changed();
    deps.wake();
  }

  function startRoom(): void {
    collected = new Set();
    nextTickAt = undefined;
    dialogue = undefined;
    animator.reset({
      x: session.layout.start.col,
      y: session.layout.start.row,
    });
    redrawBoard();
  }

  function redrawBoard(): void {
    renderer.setLevel(
      { text: stageText(session), legend: session.level.legend },
      session.layout,
      session.level.backdrop,
      session.level.introduces,
    );
  }

  function elapsed(): number | undefined {
    if (!session.level.timed) {
      return undefined;
    }
    if (startedAt === undefined) {
      return 0;
    }
    return (finishedAt ?? deps.now()) - startedAt;
  }

  function npcAt(cursor: Position): Npc | undefined {
    for (const [letter, at] of session.layout.npcs) {
      if (at.row === cursor.row && at.col === cursor.col) {
        return session.level.legend?.[letter];
      }
    }
    return undefined;
  }

  function armClock(now: number): void {
    const interval = tickIntervalOf(session);
    if (interval === undefined || session.status !== 'playing' || caught) {
      nextTickAt = undefined;
      return;
    }
    nextTickAt ??= now + interval;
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
      if (epoch === completedEpoch) {
        begin(levelIndex + 1);
      }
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
    get hazards() {
      return hazardsOf(session);
    },
    get hazardStyles() {
      return hazardStylesOf(session);
    },
    get targets() {
      return targetsOf(session);
    },
    get lastInputAt() {
      return lastInputAt;
    },
    get view(): GameView {
      return {
        levelId: session.level.id,
        keystrokes: session.keystrokes,
        par: parKeystrokes(session.level.par),
        lastKey,
        lastKeyLocked,
        dialogue,
        caught,
        snapped,
        progress: progressOf(session),
        room:
          session.rooms.length > 1
            ? { number: session.room + 1, total: session.rooms.length }
            : undefined,
        elapsedMs: elapsed(),
        status: finished ? 'finished' : session.status,
      };
    },
    goTo(levelId) {
      const index = levels.findIndex((level) => level.id === levelId);
      if (index >= 0) {
        begin(index);
      }
    },
    allows: (key) => session.rules.allowedKeys.has(key),
    nextTickIn(now) {
      if (nextTickAt === undefined || dialogue) {
        return undefined;
      }
      return Math.max(nextTickAt - now, 0);
    },
    tick(now) {
      const interval = tickIntervalOf(session);
      if (
        interval === undefined ||
        nextTickAt === undefined ||
        dialogue ||
        now < nextTickAt
      ) {
        return;
      }
      nextTickAt = now + interval;
      const result = tick(session);
      session = result.session;
      if (result.events.some((event) => event.type === 'shifted')) {
        redrawBoard();
      }
      if (result.events.some((event) => event.type === 'caught')) {
        caught = true;
        startRoom();
      }
      listener?.changed();
    },
    handleKey(key, now) {
      lastInputAt = now;
      if (dialogue) {
        dialogue = undefined;
        const interval = tickIntervalOf(session);
        if (nextTickAt !== undefined && interval !== undefined) {
          nextTickAt = now + interval;
        }
        listener?.changed();
        deps.wake();
        return;
      }
      if (session.level.timed && startedAt === undefined) {
        startedAt = now;
      }
      const result = play(session, key);
      session = result.session;
      caught = false;
      snapped = false;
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
        } else if (event.type === 'targetReached') {
          animator.pop({ x: event.at.col, y: event.at.row }, now);
        } else if (event.type === 'shifted') {
          redrawBoard();
        } else if (event.type === 'snapped') {
          snapped = true;
          animator.moveTo({ x: event.to.col, y: event.to.row }, now);
        } else if (event.type === 'roomChanged') {
          startRoom();
        } else if (event.type === 'caught') {
          caught = true;
          startRoom();
        } else if (event.type === 'completed') {
          finishedAt = now;
          listener?.levelCompleted(session.level, event.keystrokes, elapsed());
          advance();
        }
      }
      armClock(now);
      listener?.changed();
      deps.wake();
    },
  };
}
