import { describe, expect, it } from 'vitest';

import { play, startLevel, hazardsOf } from '../play.ts';
import type { LevelData, LevelEvent, LevelSession } from '../types.ts';
import { chase } from './chase.ts';

const keys = new Set(['h', 'j', 'k', 'l']);

function level(markers: string[]): LevelData {
  return {
    id: '1.7',
    introduces: [],
    text: markers.map((line) => ' '.repeat(line.length)),
    markers,
    goal: { kind: 'chase' },
    par: 'l',
  };
}

function run(data: LevelData, pressed: string) {
  let session: LevelSession = startLevel(data, keys);
  const events: LevelEvent[] = [];
  for (const key of pressed) {
    const result = play(session, key);
    session = result.session;
    events.push(...result.events);
  }
  return { session, events };
}

describe('chase validation', () => {
  it('needs a glitch and an exit', () => {
    const layout = (markers: string[]) =>
      startLevel(level(markers), keys).layout;

    expect(chase.validate(layout(['@!*']), { kind: 'chase' })).toEqual([]);
    expect(chase.validate(layout(['@ *']), { kind: 'chase' })).toEqual([
      'chase needs a "!" marker',
    ]);
    expect(chase.validate(layout(['@! ']), { kind: 'chase' })).toEqual([
      'chase needs a "*" marker',
    ]);
  });
});

describe('chase', () => {
  it('draws the glitch where it starts', () => {
    const session = startLevel(level(['@     *', '   !   ']), keys);

    expect(hazardsOf(session)).toEqual([{ row: 1, col: 3 }]);
  });

  it('steps the glitch towards the cursor after every second key', () => {
    const data = level(['@      ', '       ', '      !']);
    let session = startLevel(data, keys);

    session = play(session, 'l').session;
    expect(hazardsOf(session)).toEqual([{ row: 2, col: 6 }]);

    session = play(session, 'l').session;
    expect(hazardsOf(session)).toEqual([{ row: 2, col: 5 }]);
  });

  it('moves along the longer axis first', () => {
    const data = level(['@  ', '   ', '   ', '   ', '  !']);
    const { session } = run(data, 'll');

    expect(hazardsOf(session)).toEqual([{ row: 3, col: 2 }]);
  });

  it('falls back to the other axis when a wall blocks the first', () => {
    const data = level(['@   ', '    ', '  #!']);
    const { session } = run(data, 'hh');

    expect(hazardsOf(session)).toEqual([{ row: 1, col: 3 }]);
  });

  it('stays put when both directions are blocked', () => {
    const data = level(['@#', '#!']);
    const { session } = run(data, 'hh');

    expect(hazardsOf(session)).toEqual([{ row: 1, col: 1 }]);
  });

  it('catches the cursor and restarts the room keeping the count', () => {
    const data = level(['@ !  *']);
    const { session, events } = run(data, 'll');

    expect(events.filter((event) => event.type === 'caught')).toHaveLength(1);
    expect(session.engine.cursor).toEqual({ row: 0, col: 0 });
    expect(hazardsOf(session)).toEqual([{ row: 0, col: 2 }]);
    expect(session.keystrokes).toBe(2);
    expect(session.status).toBe('playing');
  });

  it('catches the cursor when it walks onto the glitch', () => {
    const data = level(['@!   *']);
    const { events } = run(data, 'l');

    expect(events.some((event) => event.type === 'caught')).toBe(true);
  });

  it('completes on the exit before the glitch can move', () => {
    const data = level(['@*!']);
    const { session, events } = run(data, 'l');

    expect(session.status).toBe('complete');
    expect(events.at(-1)).toEqual({ type: 'completed', keystrokes: 1 });
  });
});
