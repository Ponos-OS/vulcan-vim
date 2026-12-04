import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { play, startLevel } from '../src/core/level/play.ts';
import type {
  LevelData,
  LevelEvent,
  WorldFile,
} from '../src/core/level/types.ts';
import { allowedKeys } from '../src/core/level/unlocks.ts';
import { cheapest, MOTIONS } from './support/cheapest.ts';

const worlds = [1, 2, 3].map((n): WorldFile =>
  JSON.parse(readFileSync(`public/levels/world-${n}.json`, 'utf8')),
);
const joined = worlds.flatMap((world) => world.levels);

function run(id: string, pressed: readonly string[]) {
  const index = joined.findIndex((level) => level.id === id);
  const data = joined[index] as LevelData;
  let session = startLevel(data, allowedKeys(joined, index));
  const events: LevelEvent[] = [];
  for (const key of pressed) {
    const result = play(session, key);
    session = result.session;
    events.push(...result.events);
  }
  return { session, events };
}

const STRETCH_PARS = [
  'jtbjj',
  'jj$j',
  'jf_;;;',
  'jj$jFc',
  'j$Tmj',
  'jft;;fs',
  'jj$Fyj',
  'jfr;;j',
  '^jjF_;;',
  'jj$jjFd',
  'jfd;;;l',
];

describe('3.9 The Fall', () => {
  it('changes the board while the player moves', () => {
    const { events } = run('3.9', ['l', 'l', 'l']);

    expect(events.some((event) => event.type === 'shifted')).toBe(true);
  });

  it('catches a player who only repeats l, and keeps the keystrokes', () => {
    const { session, events } = run('3.9', Array(40).fill('l'));

    expect(events.some((event) => event.type === 'caught')).toBe(true);
    expect(session.status).toBe('playing');
    expect(session.keystrokes).toBe(40);
  });

  it('leads into the next stretch after jumping off the left edge, down and back to the exit', () => {
    const { session, events } = run('3.9', [...'$jjjFb']);

    expect(events.some((event) => event.type === 'caught')).toBe(false);
    expect(events).toContainEqual({ type: 'roomChanged', room: 1 });
    expect(session.status).toBe('playing');
  });

  it('has eleven stretches and completes only on the last one', () => {
    const { session, events } = run('3.9', [...'jtbjj']);

    expect(session.rooms).toHaveLength(11);
    expect(session.room).toBe(1);
    expect(events.filter((event) => event.type === 'completed')).toEqual([]);
  });

  it.each(STRETCH_PARS.slice(1).map((_, i) => i + 1))(
    'catches a player who only walks in stretch %i',
    (room) => {
      const entry = STRETCH_PARS.slice(0, room).join('');
      const { session, events } = run('3.9', [
        ...entry,
        ...Array(60).fill('l'),
      ]);

      expect(events.some((event) => event.type === 'caught')).toBe(true);
      expect(session.status).toBe('playing');
    },
  );

  it('splits the par into one solution per stretch', () => {
    const level = joined.find((candidate) => candidate.id === '3.9');

    expect(STRETCH_PARS.join('')).toBe(level?.par);
  });

  it('never gets a wall in the NPC row', () => {
    const { session } = run('3.9', ['j', 'j', 'l', 'l', 'l', 'l', 'l', 'l']);

    expect(session.layout.walls.filter(({ row }) => row === 0)).toEqual([]);
  });
});

describe('2.8 The Splitter', () => {
  const index = joined.findIndex((level) => level.id === '2.8');
  const data = joined[index] as LevelData;
  const legs = data.goal.legs as {
    teaches: string;
    text: string[];
    target: [number, number];
    budget: number;
  }[];

  it('shows the first rewrite before any key', () => {
    const session = startLevel(data, allowedKeys(joined, index));

    expect(session.engine.lines).toEqual(legs[0]?.text);
  });

  it('snaps the cursor back when a leg runs over its budget, and never restarts the room', () => {
    const first = legs[0] as (typeof legs)[number];
    const { session, events } = run('2.8', Array(first.budget).fill('l'));

    expect(events.some((event) => event.type === 'snapped')).toBe(true);
    expect(events.some((event) => event.type === 'caught')).toBe(false);
    expect(session.engine.cursor).toEqual({ row: 1, col: 0 });
    expect(session.keystrokes).toBe(first.budget);
  });

  it('gives every leg a budget of its cheapest answer plus one', () => {
    let from = { row: 1, col: 0 };
    for (const leg of legs) {
      const target = { row: leg.target[0], col: leg.target[1] };
      expect(leg.budget).toBe((cheapest(leg.text, from, target) ?? 0) + 1);
      from = target;
    }
  });

  it('makes each of the seven motions the only way to the cheapest answer in at least two legs', () => {
    let from = { row: 1, col: 0 };
    const taught = new Map<string, number>();
    for (const leg of legs) {
      const target = { row: leg.target[0], col: leg.target[1] };
      const best = cheapest(leg.text, from, target) as number;
      const needed = MOTIONS.filter((motion) => {
        const without = cheapest(leg.text, from, target, motion);
        return without === undefined || without > best;
      });
      if (needed.length === 1) {
        const [motion] = needed as [string];
        taught.set(motion, (taught.get(motion) ?? 0) + 1);
      }
      from = target;
    }

    for (const motion of MOTIONS) {
      expect(taught.get(motion) ?? 0, motion).toBeGreaterThanOrEqual(2);
    }
  });

  it('ends with legs that need two different motions', () => {
    expect(legs.slice(-4).every((leg) => leg.teaches.includes('+'))).toBe(true);
  });
});
