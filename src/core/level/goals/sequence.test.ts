import { describe, expect, it } from 'vitest';

import { progressOf, play, startLevel, targetsOf } from '../play.ts';
import type { LevelData, LevelEvent } from '../types.ts';
import { validateLevel } from '../validate.ts';

const keys = new Set(['h', 'j', 'k', 'l']);

function level(
  targets: [number, number][],
  extra: Partial<LevelData> = {},
): LevelData {
  return {
    id: '3.1',
    name: 'Test',
    type: 'intro',
    introduces: [],
    text: ['     ', '     '],
    markers: ['@    ', '     '],
    goal: { kind: 'sequence', targets },
    par: 'l',
    ...extra,
  };
}

function run(data: LevelData, pressed: string) {
  let session = startLevel(data, keys);
  const events: LevelEvent[] = [];
  for (const key of pressed) {
    const result = play(session, key);
    session = result.session;
    events.push(...result.events);
  }
  return { session, events };
}

describe('sequence validation', () => {
  it('accepts a valid sequence', () => {
    expect(
      validateLevel(
        level([
          [0, 2],
          [1, 2],
          [1, 0],
        ]),
      ),
    ).toEqual([]);
  });

  it('needs targets', () => {
    expect(validateLevel(level([]))).toContain(
      '3.1: sequence needs a non-empty "targets" list',
    );
    expect(validateLevel(level([], { goal: { kind: 'sequence' } }))).toContain(
      '3.1: sequence needs a non-empty "targets" list',
    );
  });

  it('rejects a target on the start, on a wall or repeated', () => {
    expect(validateLevel(level([[0, 0]]))).toContain(
      '3.1: target 1 is on the start',
    );
    expect(
      validateLevel(level([[0, 1]], { markers: ['@#   ', '     '] })),
    ).toContain('3.1: target 1 is on a wall');
    expect(
      validateLevel(
        level([
          [0, 2],
          [0, 2],
        ]),
      ),
    ).toContain('3.1: targets 1 and 2 are the same cell');
  });

  it('cannot be combined with rooms', () => {
    const rooms = [{ text: ['  '], markers: ['@ '] }];

    expect(validateLevel(level([[0, 2]], { rooms }))).toContain(
      '3.1: sequence cannot be combined with rooms',
    );
  });
});

describe('sequence play', () => {
  const data = level([
    [0, 2],
    [1, 2],
    [1, 0],
  ]);

  it('shows only the current target and the progress', () => {
    const session = startLevel(data, keys);

    expect(targetsOf(session)).toEqual([{ row: 0, col: 2 }]);
    expect(progressOf(session)).toEqual({ done: 0, total: 3 });
  });

  it('lights the next target when one is reached', () => {
    const { session, events } = run(data, 'll');

    expect(events).toContainEqual({
      type: 'targetReached',
      at: { row: 0, col: 2 },
    });
    expect(targetsOf(session)).toEqual([{ row: 1, col: 2 }]);
    expect(progressOf(session)).toEqual({ done: 1, total: 3 });
    expect(session.status).toBe('playing');
  });

  it('keeps the cursor where it is between targets', () => {
    const { session } = run(data, 'll');

    expect(session.engine.cursor).toEqual({ row: 0, col: 2 });
  });

  it('ignores a later target until its turn comes', () => {
    const { session } = run(data, 'jll');

    expect(progressOf(session)).toEqual({ done: 0, total: 3 });
    expect(targetsOf(session)).toEqual([{ row: 0, col: 2 }]);
  });

  it('completes after the last target', () => {
    const { session, events } = run(data, 'lljhh');

    expect(session.status).toBe('complete');
    expect(events.at(-1)).toEqual({ type: 'completed', keystrokes: 5 });
    expect(targetsOf(session)).toEqual([]);
    expect(progressOf(session)).toEqual({ done: 3, total: 3 });
  });
});
