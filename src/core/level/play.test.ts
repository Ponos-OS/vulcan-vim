import { describe, expect, it } from 'vitest';

import { play, startLevel } from './play.ts';
import type { LevelData, LevelEvent, LevelSession } from './types.ts';

const keys = new Set(['h', 'j', 'k', 'l']);

function level(markers: string[], goal: string): LevelData {
  return {
    id: '1.1',
    name: 'Test',
    type: 'intro',
    introduces: [],
    text: markers.map((line) => '.'.repeat(line.length)),
    markers,
    goal: { kind: goal },
    par: 'l',
  };
}

function run(
  data: LevelData,
  pressed: string,
): { session: LevelSession; events: LevelEvent[] } {
  let session = startLevel(data, keys);
  const events: LevelEvent[] = [];
  for (const key of pressed) {
    const result = play(session, key);
    session = result.session;
    events.push(...result.events);
  }
  return { session, events };
}

describe('reach', () => {
  const data = level(['@ *'], 'reach');

  it('completes on the goal cell and reports the keystrokes', () => {
    const { session, events } = run(data, 'll');

    expect(session.status).toBe('complete');
    expect(events.at(-1)).toEqual({ type: 'completed', keystrokes: 2 });
  });

  it('counts locked and invalid keys', () => {
    const { session } = run(data, 'zhll');

    expect(session.keystrokes).toBe(4);
  });

  it('ignores keys once complete', () => {
    const { session, events } = run(data, 'llhh');

    expect(session.keystrokes).toBe(2);
    expect(session.engine.cursor).toEqual({ row: 0, col: 2 });
    expect(events.filter((event) => event.type === 'completed')).toHaveLength(
      1,
    );
  });

  it('is blocked by walls', () => {
    const { session } = run(level(['@#*'], 'reach'), 'll');

    expect(session.status).toBe('playing');
    expect(session.engine.cursor.col).toBe(0);
  });
});

describe('collect', () => {
  it('collects coins the cursor lands on', () => {
    const { events } = run(level(['@o o'], 'collect'), 'l');

    expect(events).toContainEqual({
      type: 'collected',
      at: { row: 0, col: 1 },
    });
  });

  it('does not collect coins a motion jumps over', () => {
    const jumped = play(
      startLevel(level(['@ooo'], 'collect'), new Set(['$'])),
      '$',
    );

    expect(jumped.events.filter((event) => event.type === 'collected')).toEqual(
      [{ type: 'collected', at: { row: 0, col: 3 } }],
    );
  });

  it('completes after the last coin when there is no goal cell', () => {
    const { session } = run(level(['@oo'], 'collect'), 'll');

    expect(session.status).toBe('complete');
  });

  it('needs the goal cell after the coins when there is one', () => {
    const data = level(['@o*'], 'collect');

    expect(run(data, 'l').session.status).toBe('playing');
    expect(run(data, 'll').session.status).toBe('complete');
  });

  it('does not count the goal cell until every coin is collected', () => {
    const data = level(['@*o'], 'collect');

    expect(run(data, 'l').session.status).toBe('playing');
    expect(run(data, 'lll').session.status).toBe('playing');
    expect(run(data, 'llh').session.status).toBe('complete');
  });

  it('collects a coin only once', () => {
    const { events } = run(level(['@oo'], 'collect'), 'lhl');

    expect(events.filter((event) => event.type === 'collected')).toHaveLength(
      1,
    );
  });
});

describe('rooms', () => {
  const twoRooms: LevelData = {
    ...level(['@*'], 'reach'),
    rooms: [{ text: ['...'], markers: ['@ *'] }],
  };

  it('moves to the next room, keeping the keystroke count', () => {
    const { session, events } = run(twoRooms, 'l');

    expect(events.at(-1)).toEqual({ type: 'roomChanged', room: 1 });
    expect(session.room).toBe(1);
    expect(session.status).toBe('playing');
    expect(session.keystrokes).toBe(1);
    expect(session.engine.cursor).toEqual({ row: 0, col: 0 });
    expect(session.layout.goal).toEqual({ row: 0, col: 2 });
  });

  it('completes with the last room', () => {
    const { session, events } = run(twoRooms, 'lll');

    expect(session.status).toBe('complete');
    expect(events.filter((e) => e.type === 'roomChanged')).toHaveLength(1);
    expect(events.at(-1)).toEqual({ type: 'completed', keystrokes: 3 });
  });

  it('does not repeat room changes after completion', () => {
    const { session } = run(twoRooms, 'lllll');

    expect(session.keystrokes).toBe(3);
  });
});

describe('editing the board', () => {
  const editing = new Set(['h', 'j', 'k', 'l', 'x', 'd', 'dd']);

  function edit(text: string[], markers: string[], pressed: readonly string[]) {
    let session = startLevel(
      {
        id: '4.1',
        name: 'Test',
        type: 'puzzle',
        introduces: [],
        text,
        markers,
        goal: { kind: 'clear', glitch: '%' },
        par: 'x',
      },
      editing,
    );
    const events: LevelEvent[] = [];
    for (const key of pressed) {
      const result = play(session, key);
      session = result.session;
      events.push(...result.events);
    }
    return { session, events };
  }

  it('tells the renderer which cells an edit changed', () => {
    const { events } = edit(['a%b', 'ccc'], ['@  ', '   '], ['l', 'x']);

    expect(events.filter((event) => event.type === 'shifted')).toEqual([
      {
        type: 'shifted',
        cells: [
          { row: 0, col: 1 },
          { row: 0, col: 2 },
        ],
      },
    ]);
  });

  it('keeps the walls with their lines when a line above is deleted', () => {
    const { session } = edit(['%', 'ab', 'cd'], ['@ ', '  ', ' #'], ['d', 'd']);

    expect(session.engine.lines).toEqual(['ab', 'cd']);
    expect(session.layout.walls).toEqual([{ row: 1, col: 1 }]);
  });

  it('does not report a shift for a key that changed nothing', () => {
    const { events } = edit(['a%'], ['@ '], ['l']);

    expect(events.some((event) => event.type === 'shifted')).toBe(false);
  });
});
