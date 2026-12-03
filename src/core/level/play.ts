import { createState, step } from '../engine.ts';
import type { Key, Position } from '../types.ts';
import { GOAL_RULES } from './goals/index.ts';
import type { GoalProgress } from './goals/types.ts';
import { parseLayout, roomsOf } from './layout.ts';
import type {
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
  return {
    ...base,
    room,
    layout,
    engine: createState(text, { cursor: layout.start, blocked: layout.walls }),
    goal: goalRule(base.level).start(layout, base.level.goal),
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
  const updated = rule.update(session.goal, {
    layout: session.layout,
    cursor: stepped.state.cursor,
    keystrokes,
  });
  const events: LevelEvent[] = [...stepped.events, ...updated.events];
  const counted = { ...session, keystrokes };

  if (updated.events.some((event) => event.type === 'caught')) {
    return { session: enterRoom(counted, session.room), events };
  }

  const complete = rule.isComplete(updated.goal, session.layout);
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
      engine: stepped.state,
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
    cursor: session.engine.cursor,
  });
  if (updated.events.some((event) => event.type === 'caught')) {
    return {
      session: enterRoom(session, session.room),
      events: updated.events,
    };
  }
  return {
    session: { ...session, goal: updated.goal },
    events: updated.events,
  };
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

function goalRule(level: LevelData) {
  const rule = GOAL_RULES[level.goal.kind];
  if (!rule) {
    throw new Error(`${level.id}: unknown goal kind "${level.goal.kind}"`);
  }
  return rule;
}
