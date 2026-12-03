import { createState, step } from '../engine.ts';
import type { Key } from '../types.ts';
import { GOAL_RULES } from './goals/index.ts';
import { parseLayout } from './layout.ts';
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
  const layout = parseLayout(level);
  const rule = goalRule(level);
  return {
    level,
    layout,
    rules: { allowedKeys },
    engine: createState(level.text, {
      cursor: layout.start,
      blocked: layout.walls,
    }),
    goal: rule.start(layout),
    keystrokes: 0,
    status: 'playing',
  };
}

export function play(session: LevelSession, key: Key): LevelPlayResult {
  if (session.status === 'complete') return { session, events: [] };

  const rule = goalRule(session.level);
  const stepped = step(session.engine, key, session.rules);
  const updated = rule.update(session.goal, {
    layout: session.layout,
    cursor: stepped.state.cursor,
  });
  const keystrokes = session.keystrokes + 1;
  const complete = rule.isComplete(updated.goal, session.layout);

  const events: LevelEvent[] = [...stepped.events, ...updated.events];
  if (complete) events.push({ type: 'completed', keystrokes });

  return {
    session: {
      ...session,
      engine: stepped.state,
      goal: updated.goal,
      keystrokes,
      status: complete ? 'complete' : 'playing',
    },
    events,
  };
}

function goalRule(level: LevelData) {
  const rule = GOAL_RULES[level.goal.kind];
  if (!rule)
    throw new Error(`${level.id}: unknown goal kind "${level.goal.kind}"`);
  return rule;
}
