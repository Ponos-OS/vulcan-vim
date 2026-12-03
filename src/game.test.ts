import { describe, expect, it } from 'vitest';

import { createAnimator } from './anim/animator.ts';
import type { LevelData } from './core/level/types.ts';
import { bumpDirection, createGame, NEXT_LEVEL_DELAY_MS } from './game.ts';

function level(id: string, markers: string[], goal = 'reach'): LevelData {
  return {
    id,
    introduces: id === '1.1' ? ['h', 'j', 'k', 'l'] : [],
    text: markers.map((line) => ' '.repeat(line.length)),
    markers,
    goal: { kind: goal },
    par: 'l',
  };
}

function setup(levels: LevelData[]) {
  const animator = createAnimator({ reducedMotion: false });
  const shown: string[] = [];
  const timers: { callback: () => void; ms: number }[] = [];
  let wakes = 0;
  const clock = 500;
  const game = createGame({
    levels,
    animator,
    renderer: { setLevel: (shownLevel) => shown.push(shownLevel.id) },
    now: () => clock,
    later: (callback, ms) => timers.push({ callback, ms }),
    wake: () => wakes++,
  });
  return { game, animator, shown, timers, wakes: () => wakes };
}

describe('game', () => {
  it('shows the first level with the cursor on its start', () => {
    const { shown, animator } = setup([level('1.1', [' @ *'])]);

    expect(shown).toEqual(['1.1']);
    expect(animator.cursor).toEqual({ x: 1, y: 0 });
  });

  it('glides the cursor on a move and wakes the loop', () => {
    const { game, animator, wakes } = setup([level('1.1', ['@  *'])]);
    const before = wakes();

    game.handleKey('l', 0);
    animator.update(1000);

    expect(animator.cursor.x).toBe(1);
    expect(wakes()).toBeGreaterThan(before);
  });

  it('bumps against a wall in the direction of the key', () => {
    const { game, animator } = setup([level('1.1', ['@#*'])]);

    game.handleKey('l', 0);
    animator.update(45);

    expect(animator.bumpOffset.x).toBeGreaterThan(0);
  });

  it('remembers collected coins and pops them', () => {
    const { game, animator } = setup([level('1.1', ['@oo'], 'collect')]);

    game.handleKey('l', 0);

    expect(game.collected).toEqual(new Set(['0,1']));
    expect(animator.pops).toHaveLength(1);
  });

  it('moves to the next level after a delay, then loops around', () => {
    const { game, shown, timers } = setup([
      level('1.1', ['@*']),
      level('1.2', ['@*']),
    ]);

    game.handleKey('l', 0);
    expect(timers).toHaveLength(1);
    expect(timers[0]?.ms).toBe(NEXT_LEVEL_DELAY_MS);
    expect(shown).toEqual(['1.1']);

    timers[0]?.callback();
    expect(shown).toEqual(['1.1', '1.2']);

    game.handleKey('l', 1000);
    timers[1]?.callback();
    expect(shown).toEqual(['1.1', '1.2', '1.1']);
    expect(game.collected.size).toBe(0);
  });

  it('starts the blink cycle when a level begins', () => {
    const { game } = setup([level('1.1', ['@ *'])]);

    expect(game.lastInputAt).toBe(500);
  });

  it('records the time of the last input', () => {
    const { game } = setup([level('1.1', ['@ *'])]);

    game.handleKey('l', 1234);

    expect(game.lastInputAt).toBe(1234);
  });

  it('reports which keys the level allows', () => {
    const { game } = setup([level('1.1', ['@ *'])]);

    expect(game.allows('l')).toBe(true);
    expect(game.allows('w')).toBe(false);
  });
});

describe('bumpDirection', () => {
  it('points the nudge the way the key travels', () => {
    expect(bumpDirection('h')).toEqual({ x: -1, y: 0 });
    expect(bumpDirection('j')).toEqual({ x: 0, y: 1 });
    expect(bumpDirection('k')).toEqual({ x: 0, y: -1 });
    expect(bumpDirection('l')).toEqual({ x: 1, y: 0 });
    expect(bumpDirection('w')).toEqual({ x: 1, y: 0 });
  });
});
