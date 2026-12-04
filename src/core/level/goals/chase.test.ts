import { describe, expect, it } from 'vitest';

import { parseLayout } from '../layout.ts';
import { hazardsOf, play, startLevel, tick } from '../play.ts';
import type {
  PatrolData,
  GoalData,
  LevelData,
  LevelEvent,
  LevelSession,
} from '../types.ts';
import { chase } from './chase.ts';

const keys = new Set(['h', 'j', 'k', 'l']);

type Targets = readonly (readonly [number, number])[];

function patrolsIn(markers: string[], targets: Targets): PatrolData[] {
  const spawns = markers.flatMap((line, row) =>
    [...line].flatMap((char, col): (readonly [number, number])[] =>
      char === '!' ? [[row, col]] : [],
    ),
  );
  return spawns.map((at, index) => ({ at, route: [targets[index] ?? [0, 0]] }));
}

function goalOf(markers: string[], targets: Targets): GoalData {
  return { kind: 'chase', patrols: patrolsIn(markers, targets) };
}

function level(markers: string[], targets: Targets = [[0, 0]]): LevelData {
  return {
    id: '1.7',
    name: 'Test',
    type: 'boss',
    introduces: [],
    text: markers.map((line) => ' '.repeat(line.length)),
    markers: markers.map((line) => line.replaceAll('!', ' ')),
    goal: goalOf(markers, targets),
    par: 'l',
  };
}

function press(session: LevelSession, pressed: string) {
  let current = session;
  const events: LevelEvent[] = [];
  for (const key of pressed) {
    const result = play(current, key);
    current = result.session;
    events.push(...result.events);
  }
  return { session: current, events };
}

function ticks(session: LevelSession, count: number) {
  let current = session;
  const events: LevelEvent[] = [];
  const seen: ReturnType<typeof hazardsOf>[] = [];
  for (let i = 0; i < count; i++) {
    const result = tick(current);
    current = result.session;
    events.push(...result.events);
    seen.push(hazardsOf(current));
  }
  return { session: current, events, seen };
}

const RING = ['#####', '#!  #', '# # #', '#   #', '#####'];
const RING_ROUTE = [
  { row: 2, col: 1 },
  { row: 3, col: 1 },
  { row: 3, col: 2 },
  { row: 3, col: 3 },
  { row: 2, col: 3 },
  { row: 1, col: 3 },
  { row: 1, col: 2 },
  { row: 1, col: 1 },
];

describe('chase validation', () => {
  const layoutOf = (markers: string[]) => parseLayout({ markers });
  const patrol = (route: PatrolData['route']): PatrolData => ({
    at: [0, 1],
    route,
  });

  it('needs a patrol and an exit', () => {
    const one = { kind: 'chase', patrols: [patrol([[0, 0]])] };

    expect(chase.validate(layoutOf(['@ *']), one)).toEqual([]);
    expect(chase.validate(layoutOf(['@ *']), { kind: 'chase' })).toEqual([
      'chase needs at least one patrol',
    ]);
    expect(chase.validate(layoutOf(['@  ']), one)).toEqual([
      'chase needs a "*" marker',
    ]);
  });

  it('needs a non-empty route for every patrol', () => {
    const data = {
      kind: 'chase',
      patrols: [patrol([[0, 0]]), patrol([])],
    };

    expect(chase.validate(layoutOf(['@ *']), data)).toEqual([
      'every patrol needs a non-empty route',
    ]);
  });

  it('accepts a patrol style and does not require one', () => {
    const styled = patrol([[0, 0]]);
    const data = {
      kind: 'chase',
      patrols: [
        { ...styled, style: { sprite: 'alien', color: '#fc8181' } },
        patrol([[0, 0]]),
      ],
    };

    expect(chase.validate(layoutOf(['@ *']), data as GoalData)).toEqual([]);
  });

  it('rejects an unknown sprite and a color that is not #rrggbb', () => {
    const styled = (style: unknown) => ({
      kind: 'chase',
      patrols: [{ ...patrol([[0, 0]]), style }],
    });

    expect(
      chase.validate(
        layoutOf(['@ *']),
        styled({ sprite: 'blob', color: '#fc8181' }) as GoalData,
      ),
    ).toEqual(['unknown patrol sprite "blob"']);
    expect(
      chase.validate(
        layoutOf(['@ *']),
        styled({ sprite: 'alien', color: 'red" onload="x' }) as GoalData,
      ),
    ).toEqual(['patrol color "red" onload="x" must look like #rrggbb']);
  });

  it('hands each glitch its own style, in patrol order', () => {
    const style = { sprite: 'alien', color: '#4fd1c5' } as const;
    const data = {
      kind: 'chase',
      patrols: [{ ...patrol([[0, 0]]), style }, patrol([[0, 0]])],
    };
    const goal = chase.start(layoutOf(['@ *']), data as GoalData);

    expect(chase.hazardStyles?.(goal)).toEqual([style, undefined]);
  });
});

describe('chase', () => {
  it('draws every glitch where it starts', () => {
    const session = startLevel(
      level(
        ['@     *', '   !  !'],
        [
          [0, 0],
          [0, 0],
        ],
      ),
      keys,
    );

    expect(hazardsOf(session)).toEqual([
      { row: 1, col: 3 },
      { row: 1, col: 6 },
    ]);
  });

  it('does not move the glitch when keys are pressed', () => {
    const data = level(['#####', '#@  #', '# ! #', '#####']);
    const { session } = press(startLevel(data, keys), 'lllhhhjk');

    expect(hazardsOf(session)).toEqual([{ row: 2, col: 2 }]);
  });

  it('circles the block it targets, over and over', () => {
    const data = level([...RING, '#@  #'], [[2, 2]]);
    const { seen } = ticks(startLevel(data, keys), 16);

    expect(seen.slice(0, 8).map(([cell]) => cell)).toEqual(RING_ROUTE);
    expect(seen.slice(8)).toEqual(seen.slice(0, 8));
  });

  it('circles the other way round when it starts heading the other way', () => {
    const data = level(
      ['#####', '# ! #', '# # #', '#   #', '#####', '#@  #'],
      [[2, 2]],
    );
    const { seen } = ticks(startLevel(data, keys), 3);

    expect(seen.map(([cell]) => cell)).toEqual([
      { row: 1, col: 1 },
      { row: 2, col: 1 },
      { row: 3, col: 1 },
    ]);
  });

  it('only turns back at a dead end', () => {
    const data = level(['#####', '#!  #', '#####', '#@  #'], [[1, 4]]);
    const { seen } = ticks(startLevel(data, keys), 5);

    expect(seen.map(([cell]) => cell?.col)).toEqual([2, 3, 2, 1, 2]);
  });

  it('stays put when it is boxed in', () => {
    const data = level(['###', '#!#', '###', '#@ '], [[0, 0]]);
    const { seen } = ticks(startLevel(data, keys), 2);

    expect(seen).toEqual([[{ row: 1, col: 1 }], [{ row: 1, col: 1 }]]);
  });

  it('moves on to the next waypoint once it gets there, and loops back', () => {
    const data: LevelData = {
      ...level(['#######', '#!    #', '#######', '#@  #']),
      goal: {
        kind: 'chase',
        patrols: [
          {
            at: [1, 1],
            route: [
              [1, 5],
              [1, 1],
            ],
          },
        ],
      },
    };
    const { seen } = ticks(startLevel(data, keys), 12);

    expect(seen.map(([cell]) => cell?.col)).toEqual([
      2, 3, 4, 5, 4, 3, 2, 1, 2, 3, 4, 5,
    ]);
  });

  it('runs the same route every time, whatever the cursor does', () => {
    const data = level([...RING, '#@  #'], [[2, 2]]);
    const route = (pressed: string) => {
      let session = startLevel(data, keys);
      const cells = [];
      for (const key of pressed) {
        session = play(session, key).session;
        session = tick(session).session;
        cells.push(hazardsOf(session));
      }
      return cells;
    };

    expect(route('lhlhlhlh')).toEqual(route('jjjkkkll'));
  });

  it('gives each glitch its own route', () => {
    const data = level(
      ['#######', '#!   !#', '# ### #', '#     #', '#######', '#@  #'],
      [
        [2, 3],
        [2, 3],
      ],
    );
    const { seen } = ticks(startLevel(data, keys), 2);

    expect(seen[0]).toEqual([
      { row: 2, col: 1 },
      { row: 1, col: 4 },
    ]);
  });

  it('catches a cursor that stands still when a glitch reaches it', () => {
    const data = level(['#####', '#!  #', '# # #', '#  @#', '#####'], [[2, 2]]);
    const { session, events } = ticks(startLevel(data, keys), 4);

    expect(events).toEqual([{ type: 'caught' }]);
    expect(session.engine.cursor).toEqual({ row: 3, col: 3 });
    expect(hazardsOf(session)).toEqual([{ row: 1, col: 1 }]);
  });

  it('keeps the keystroke count when a tick catches the cursor', () => {
    const data = level(['#####', '#!  #', '# # #', '#  @#', '#####'], [[2, 2]]);
    const started = press(startLevel(data, keys), 'hl').session;
    const { session } = ticks(started, 4);

    expect(session.keystrokes).toBe(2);
    expect(session.status).toBe('playing');
  });

  it('catches the cursor when it walks onto a glitch', () => {
    const data = level(['#####', '#@! #', '#####']);
    const { session, events } = press(startLevel(data, keys), 'l');

    expect(events.filter((event) => event.type === 'caught')).toHaveLength(1);
    expect(session.engine.cursor).toEqual({ row: 1, col: 1 });
    expect(session.keystrokes).toBe(1);
  });

  it('completes on the exit', () => {
    const data = level(['#####', '#@*!#', '#####']);
    const { session, events } = press(startLevel(data, keys), 'l');

    expect(session.status).toBe('complete');
    expect(events.at(-1)).toEqual({ type: 'completed', keystrokes: 1 });
  });
});
