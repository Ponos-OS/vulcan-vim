import { createState, step } from '../engine.ts';
import {
  applyEdits,
  diffCells,
  isBlocked,
  withWalls,
  type Board,
} from './board.ts';
import type { Key, Position } from '../types.ts';
import { GOAL_RULES } from './goals/index.ts';
import type { GoalProgress } from './goals/types.ts';
import { parseLayout, roomsOf } from './layout.ts';
import type {
  HazardStyle,
  LevelData,
  LevelEvent,
  LevelPlayResult,
  LevelSession,
} from './types.ts';

export function startLevel(
  level: LevelData,
  allowedKeys: ReadonlySet<Key>,
): LevelSession {
  return enterRoom(
    {
      level,
      rooms: roomsOf(level),
      rules: { allowedKeys },
      keystrokes: 0,
    },
    0,
  );
}

function enterRoom(
  base: Pick<LevelSession, 'level' | 'rooms' | 'rules' | 'keystrokes'>,
  room: number,
): LevelSession {
  const { text, markers } = base.rooms[room] as LevelSession['rooms'][number];
  const layout = parseLayout({ markers });
  const rule = goalRule(base.level);
  const goal = rule.start(layout, base.level.goal, text);
  const opened = applyEdits(
    createState(text, { cursor: layout.start, blocked: layout.walls }),
    layout,
    rule.opening?.(goal, text),
  );
  return {
    ...base,
    room,
    layout: opened.layout,
    engine: opened.engine,
    goal,
    status: 'playing',
  };
}

export function play(session: LevelSession, key: Key): LevelPlayResult {
  if (session.status === 'complete') {
    return { session, events: [] };
  }

  const rule = goalRule(session.level);
  const stepped = step(session.engine, key, session.rules);
  const keystrokes = session.keystrokes + 1;
  const edited = diffCells(session.engine.lines, stepped.state.lines);
  const layout =
    stepped.state.blocked === session.engine.blocked
      ? session.layout
      : withWalls(stepped.state, session.layout);
  const updated = rule.update(session.goal, {
    layout,
    lines: stepped.state.lines,
    cursor: stepped.state.cursor,
    keystrokes,
    engineEvents: stepped.events,
  });
  const board = withCursor(
    applyEdits(stepped.state, layout, updated.edits),
    updated.cursor,
  );
  const events: LevelEvent[] = [
    ...stepped.events,
    ...updated.events,
    ...shiftedEvents(board, edited),
  ];
  const counted = { ...session, keystrokes };

  if (isCaught(updated.events, board)) {
    return {
      session: enterRoom(counted, session.room),
      events: [...events, ...caughtOnce(events)],
    };
  }

  const complete = rule.isComplete(updated.goal, board.layout);
  if (complete && session.room + 1 < session.rooms.length) {
    events.push({ type: 'roomChanged', room: session.room + 1 });
    return { session: enterRoom(counted, session.room + 1), events };
  }
  if (complete) {
    events.push({ type: 'completed', keystrokes });
  }

  return {
    session: {
      ...counted,
      layout: board.layout,
      engine: board.engine,
      goal: updated.goal,
      status: complete ? 'complete' : 'playing',
    },
    events,
  };
}

export function tick(session: LevelSession): LevelPlayResult {
  const rule = goalRule(session.level);
  if (!rule.tick || session.status === 'complete') {
    return { session, events: [] };
  }
  const updated = rule.tick(session.goal, {
    layout: session.layout,
    lines: session.engine.lines,
    cursor: session.engine.cursor,
  });
  const board = withCursor(
    applyEdits(session.engine, session.layout, updated.edits),
    updated.cursor,
  );
  const events: LevelEvent[] = [...updated.events, ...shiftedEvents(board)];
  if (isCaught(updated.events, board)) {
    return {
      session: enterRoom(session, session.room),
      events: [...events, ...caughtOnce(events)],
    };
  }
  return {
    session: {
      ...session,
      layout: board.layout,
      engine: board.engine,
      goal: updated.goal,
    },
    events,
  };
}

function withCursor(board: Board, cursor: Position | undefined): Board {
  if (!cursor) {
    return board;
  }
  return {
    ...board,
    engine: { ...board.engine, cursor, wantedCol: cursor.col, pending: {} },
  };
}

function shiftedEvents(
  board: Board,
  edited: readonly Position[] = [],
): LevelEvent[] {
  const cells = [...edited, ...board.changed];
  return cells.length > 0 ? [{ type: 'shifted', cells }] : [];
}

function isCaught(events: readonly LevelEvent[], board: Board): boolean {
  return (
    events.some((event) => event.type === 'caught') || isBlocked(board.engine)
  );
}

function caughtOnce(events: readonly LevelEvent[]): LevelEvent[] {
  return events.some((event) => event.type === 'caught')
    ? []
    : [{ type: 'caught' }];
}

export function tickIntervalOf(session: LevelSession): number | undefined {
  return goalRule(session.level).tickMs;
}

export function targetsOf(session: LevelSession): readonly Position[] {
  return goalRule(session.level).targets?.(session.goal) ?? [];
}

export function progressOf(session: LevelSession): GoalProgress | undefined {
  return goalRule(session.level).progress?.(session.goal);
}

export function hazardsOf(session: LevelSession): readonly Position[] {
  return goalRule(session.level).hazards?.(session.goal) ?? [];
}

export function hazardStylesOf(
  session: LevelSession,
): readonly (HazardStyle | undefined)[] {
  return goalRule(session.level).hazardStyles?.(session.goal) ?? [];
}

function goalRule(level: LevelData) {
  const rule = GOAL_RULES[level.goal.kind];
  if (!rule) {
    throw new Error(`${level.id}: unknown goal kind "${level.goal.kind}"`);
  }
  return rule;
}
