import { describe, expect, it } from 'vitest';

import { play, startLevel } from '../play.ts';
import { parseLayout } from '../layout.ts';
import type { LevelData, LevelEvent } from '../types.ts';
import { fall } from './fall.ts';

const keys = new Set(['h', 'j', 'k', 'l', 'w', '$']);

function level(speed: unknown, grace?: unknown): LevelData {
  return {
    id: '3.9',
    name: 'Test',
    type: 'boss',
    introduces: [],
    text: ['aaaa bbbb cccc', 'dddd eeee ffff'],
    markers: ['@            *', '              '],
    goal: { kind: 'fall', speed, grace },
    par: 'w',
  };
}

function run(data: LevelData, pressed: readonly string[]) {
  let session = startLevel(data, keys);
  const events: LevelEvent[] = [];
  for (const key of pressed) {
    const result = play(session, key);
    session = result.session;
    events.push(...result.events);
  }
  return { session, events };
}

describe('fall', () => {
  it('closes speed columns per keystroke in every row', () => {
    const { session, events } = run(level(1), ['l', 'l']);

    expect(session.layout.walls).toHaveLength(4);
    expect(events.filter((event) => event.type === 'shifted')).toHaveLength(2);
  });

  it('catches a cursor the front overtakes and restarts the room, keeping keystrokes', () => {
    const { session, events } = run(level(2), ['j']);

    expect(events.some((event) => event.type === 'caught')).toBe(true);
    expect(session.keystrokes).toBe(1);
    expect(session.layout.walls).toEqual([]);
    expect(session.engine.cursor).toEqual({ row: 0, col: 0 });
  });

  it('replays the same collapse after a restart', () => {
    const { session } = run(level(2), ['j', 'w', 'w']);

    expect(session.layout.walls).toHaveLength(8);
  });

  it('lets a long jump outrun the front and finish on the exit', () => {
    const { session } = run(level(3), ['w', 'w', 'l', 'l', 'l']);

    expect(session.status).toBe('complete');
  });

  it('is complete once the exit was reached', () => {
    expect(
      fall.isComplete(
        { speed: 1, keys: 1, reached: true },
        parseLayout({ markers: [] }),
      ),
    ).toBe(true);
  });

  it.each([0, -1, 1.5, '2', undefined])('rejects speed %s', (speed) => {
    const problems = fall.validate(parseLayout({ markers: ['@*'] }), {
      kind: 'fall',
      speed,
    });

    expect(problems).toEqual(['fall needs a positive integer "speed"']);
  });

  it('waits grace keystrokes before the first column falls', () => {
    const { session } = run(level(1, 2), ['k', 'j']);

    expect(session.layout.walls).toEqual([]);
    expect(run(level(1, 2), ['l', 'l', 'l']).session.layout.walls).toHaveLength(
      2,
    );
  });

  it.each([-1, 1.5, '1'])('rejects grace %s', (grace) => {
    expect(
      fall.validate(parseLayout({ markers: ['@*'] }), {
        kind: 'fall',
        speed: 1,
        grace,
      }),
    ).toEqual(['fall "grace" must be a non-negative integer']);
  });

  it('leaves blank rows alone, as there is no text to eat', () => {
    const data = {
      ...level(1),
      text: ['      ', 'aaaaaa'],
      markers: ['S     ', '@    *'],
    };
    const { session } = run(data, ['l', 'l']);

    expect(session.layout.walls.every(({ row }) => row === 1)).toBe(true);
    expect(session.layout.walls.length).toBeGreaterThan(0);
  });

  it('restarts the room when a key bumps into the collapsed edge', () => {
    const { session, events } = run(level(1), ['l', 'l', 'h', 'h', 'h']);

    expect(events.some((event) => event.type === 'caught')).toBe(true);
    expect(session.layout.walls).toEqual([]);
    expect(session.engine.cursor).toEqual({ row: 0, col: 0 });
  });

  it('does not restart on a bump before anything has collapsed', () => {
    const { session, events } = run(level(1, 5), ['k']);

    expect(events.some((event) => event.type === 'caught')).toBe(false);
    expect(session.engine.cursor).toEqual({ row: 0, col: 0 });
  });

  it('needs an exit', () => {
    expect(
      fall.validate(parseLayout({ markers: ['@'] }), {
        kind: 'fall',
        speed: 1,
      }),
    ).toEqual(['fall needs a "*" marker']);
  });
});
