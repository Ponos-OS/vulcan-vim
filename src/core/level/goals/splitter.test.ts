import { describe, expect, it } from 'vitest';

import { parseLayout } from '../layout.ts';
import { play, progressOf, startLevel, targetsOf } from '../play.ts';
import type { GoalData, LevelData, LevelEvent } from '../types.ts';
import { splitter } from './splitter.ts';

const keys = new Set(['h', 'j', 'k', 'l', 'w', 'b']);
const clean = ['one two three four'];

function leg(text: string, target: [number, number], budget: number) {
  return { text: [text], target, budget };
}

const legs = [
  leg('one two three four', [0, 4], 2),
  leg('one two th.ee four', [0, 8], 3),
  leg('one two three f_ur', [0, 14], 2),
];

function level(goalLegs: unknown = legs): LevelData {
  return {
    id: '2.8',
    name: 'Test',
    type: 'boss',
    introduces: [],
    text: clean,
    markers: ['@                 '],
    goal: { kind: 'splitter', legs: goalLegs },
    par: 'w',
  };
}

function run(pressed: string, data = level()) {
  let session = startLevel(data, keys);
  const events: LevelEvent[] = [];
  for (const key of pressed) {
    const result = play(session, key);
    session = result.session;
    events.push(...result.events);
  }
  return { session, events };
}

describe('splitter', () => {
  it('rewrites the board to the first leg before any key', () => {
    const data = level([leg('o.e two three four', [0, 4], 2)]);

    expect(startLevel(data, keys).engine.lines).toEqual(['o.e two three four']);
  });

  it('lights only the current target and counts the legs', () => {
    const { session } = run('w');

    expect(targetsOf(session)).toEqual([{ row: 0, col: 8 }]);
    expect(progressOf(session)).toEqual({ done: 1, total: 3 });
  });

  it('swaps the previous rewrite for the next one when a target is reached', () => {
    const { session, events } = run('w');

    expect(session.engine.lines).toEqual(['one two th.ee four']);
    expect(events.some((e) => e.type === 'targetReached')).toBe(true);
    expect(events.some((e) => e.type === 'shifted')).toBe(true);
    expect(run('ww').session.engine.lines).toEqual(['one two three f_ur']);
  });

  it('snaps back to the start of the leg when the budget is used up', () => {
    const { session, events } = run('ll');

    expect(events.filter((e) => e.type === 'snapped')).toHaveLength(1);
    expect(session.engine.cursor).toEqual({ row: 0, col: 0 });
    expect(session.keystrokes).toBe(2);
    expect(session.status).toBe('playing');
  });

  it('snaps back to where the leg began, not to the level start', () => {
    const { session } = run('wlll');

    expect(session.engine.cursor).toEqual({ row: 0, col: 4 });
    expect(session.keystrokes).toBe(4);
  });

  it('lets the player try the same leg again with a fresh budget', () => {
    const { session } = run('llw');

    expect(progressOf(session)).toEqual({ done: 1, total: 3 });
  });

  it('completes after the last target', () => {
    const { session, events } = run('www');

    expect(session.status).toBe('complete');
    expect(events.some((e) => e.type === 'completed')).toBe(true);
  });

  it('never restarts the room', () => {
    const { events } = run('lllllllll');

    expect(events.some((e) => e.type === 'caught')).toBe(false);
  });

  describe('validate', () => {
    const layout = parseLayout({ markers: ['@                 '] });
    const check = (data: GoalData) => splitter.validate(layout, data, clean);

    it('accepts well-formed legs', () => {
      expect(check({ kind: 'splitter', legs })).toEqual([]);
    });

    it.each<[string, unknown]>([
      ['missing legs', undefined],
      ['no legs', []],
      ['a leg without text', [{ target: [0, 4], budget: 2 }]],
      ['a leg without a target', [{ text: clean, budget: 2 }]],
      ['a fractional budget', [leg(clean[0] as string, [0, 4], 1.5)]],
      ['a budget below one', [leg(clean[0] as string, [0, 4], 0)]],
    ])('rejects %s', (_name, bad) => {
      expect(check({ kind: 'splitter', legs: bad })).toHaveLength(1);
    });

    it('rejects a leg whose text has another shape than the level', () => {
      expect(
        check({ kind: 'splitter', legs: [leg('one two', [0, 4], 2)] }),
      ).toEqual(['leg 1 text must have the shape of the level text']);
    });

    it('rejects a target outside the board', () => {
      expect(
        check({ kind: 'splitter', legs: [leg(clean[0] as string, [3, 0], 2)] }),
      ).toEqual(['leg 1 target is outside the board']);
    });

    it('rejects a target on the cell where its leg starts', () => {
      expect(
        check({
          kind: 'splitter',
          legs: [
            leg(clean[0] as string, [0, 4], 2),
            leg(clean[0] as string, [0, 4], 2),
          ],
        }),
      ).toEqual(['leg 2 target is where the leg starts']);
    });
  });
});
