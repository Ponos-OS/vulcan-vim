import { describe, expect, it } from 'vitest';

import { createAnimator } from './anim/animator.ts';
import type { LevelData } from './core/level/types.ts';
import { GLITCH_STEP_MS } from './core/level/goals/chase.ts';
import { bumpDirection, createGame, NEXT_LEVEL_DELAY_MS } from './game.ts';

function level(id: string, markers: string[], goal = 'reach'): LevelData {
  return {
    id,
    name: 'Test',
    type: 'intro',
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
    renderer: { setLevel: () => {} },
    listener: {
      levelStarted: (started) => shown.push(started.id),
      levelCompleted: () => {},
      changed: () => {},
    },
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

  it('moves to the next level after a delay, then stops on the last', () => {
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
    expect(timers).toHaveLength(1);
    expect(shown).toEqual(['1.1', '1.2']);
    expect(game.view.status).toBe('finished');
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

function npcLevel(id: string, markers: string[]): LevelData {
  return {
    ...level(id, markers),
    legend: { S: { name: 'Scribe', lines: ['Hello.', 'Bye.'] } },
  };
}

function listening(levels: LevelData[], startAt?: string) {
  const calls: string[] = [];
  const timers: (() => void)[] = [];
  const animator = createAnimator({ reducedMotion: false });
  const game = createGame({
    levels,
    animator,
    startAt,
    renderer: { setLevel: () => {} },
    now: () => 0,
    later: (callback) => timers.push(callback),
    wake: () => {},
    listener: {
      levelStarted: (started) => calls.push(`start ${started.id}`),
      levelCompleted: (done, keystrokes) =>
        calls.push(`done ${done.id} ${keystrokes}`),
      changed: () => calls.push('changed'),
    },
  });
  return { game, calls, timers };
}

describe('game view', () => {
  it('counts keystrokes against par and remembers the last key', () => {
    const { game } = setup([level('1.1', ['@  *'])]);

    game.handleKey('l', 0);

    expect(game.view).toMatchObject({
      levelId: '1.1',
      keystrokes: 1,
      par: 1,
      lastKey: 'l',
      lastKeyLocked: false,
      status: 'playing',
    });
  });

  it('flags a key the level has not unlocked', () => {
    const { game } = setup([level('1.1', ['@ *'])]);

    game.handleKey('w', 0);
    expect(game.view.lastKeyLocked).toBe(true);

    game.handleKey('l', 1);
    expect(game.view.lastKeyLocked).toBe(false);
  });

  it('reports a completed level while the next one is pending', () => {
    const { game } = setup([level('1.1', ['@*']), level('1.2', ['@*'])]);

    game.handleKey('l', 0);

    expect(game.view.status).toBe('complete');
  });
});

describe('game listener', () => {
  it('announces starts, completions and changes', () => {
    const { game, calls, timers } = listening([
      level('1.1', ['@*']),
      level('1.2', ['@*']),
    ]);
    expect(calls).toEqual(['start 1.1', 'changed']);

    game.handleKey('l', 0);
    expect(calls).toContain('done 1.1 1');

    timers[0]?.();
    expect(calls.at(-2)).toBe('start 1.2');
  });

  it('resumes at the requested level and ignores an unknown one', () => {
    const levels = [level('1.1', ['@*']), level('1.2', ['@*'])];

    expect(listening(levels, '1.2').game.level.id).toBe('1.2');
    expect(listening(levels, '9.9').game.level.id).toBe('1.1');
  });

  it('goes to any listed level and cancels a pending advance', () => {
    const { game, timers } = listening([
      level('1.1', ['@*']),
      level('1.2', ['@*']),
      level('1.3', ['@*']),
    ]);
    game.handleKey('l', 0);

    game.goTo('1.1');
    timers[0]?.();

    expect(game.level.id).toBe('1.1');
    expect(game.view.keystrokes).toBe(0);
  });

  it('ignores goTo for an unknown level', () => {
    const { game } = listening([level('1.1', ['@*'])]);

    game.goTo('4.2');

    expect(game.level.id).toBe('1.1');
  });
});

describe('npc dialogue', () => {
  it('opens when the cursor lands on an npc and keeps the same lines', () => {
    const { game } = setup([npcLevel('1.1', ['@S *'])]);

    game.handleKey('l', 0);
    expect(game.view.dialogue).toEqual({
      name: 'Scribe',
      lines: ['Hello.', 'Bye.'],
    });

    game.handleKey('l', 1);
    expect(game.view.dialogue).toBeUndefined();

    game.handleKey('h', 2);
    game.handleKey('l', 3);
    expect(game.view.dialogue?.lines).toEqual(['Hello.', 'Bye.']);
  });

  it('consumes the key that closes it', () => {
    const { game } = setup([npcLevel('1.1', ['@S *'])]);
    game.handleKey('l', 0);

    game.handleKey('l', 1);

    expect(game.view.keystrokes).toBe(1);
    expect(game.layout.start.col).toBe(0);
  });
});

function roomsGame(extra: Partial<LevelData> = {}) {
  const rooms: string[] = [];
  const completed: (number | undefined)[] = [];
  const animator = createAnimator({ reducedMotion: false });
  let clock = 0;
  const game = createGame({
    levels: [
      {
        ...level('1.1', ['@*']),
        rooms: [{ text: ['   '], markers: ['@ *'] }],
        ...extra,
      },
    ],
    animator,
    renderer: { setLevel: (room) => rooms.push(room.text.join('|')) },
    listener: {
      levelStarted: () => {},
      levelCompleted: (_level, _keystrokes, elapsedMs) =>
        completed.push(elapsedMs),
      changed: () => {},
    },
    now: () => clock,
    later: () => {},
    wake: () => {},
  });
  return {
    game,
    animator,
    rooms,
    completed,
    setClock: (value: number) => {
      clock = value;
    },
  };
}

describe('rooms in the game', () => {
  it('shows the next room and resets the cursor and coins', () => {
    const { game, animator, rooms } = roomsGame();

    game.handleKey('l', 0);

    expect(rooms).toEqual(['  ', '   ']);
    expect(game.layout.goal).toEqual({ row: 0, col: 2 });
    expect(animator.cursor).toEqual({ x: 0, y: 0 });
    expect(game.view.status).toBe('playing');
    expect(game.collected.size).toBe(0);
  });
});

describe('stopwatch', () => {
  it('is absent on an untimed level', () => {
    const { game } = roomsGame();

    expect(game.view.elapsedMs).toBeUndefined();
  });

  it('starts at the first key and stops at completion', () => {
    const { game, setClock, completed } = roomsGame({ timed: true });
    expect(game.view.elapsedMs).toBe(0);

    setClock(1000);
    expect(game.view.elapsedMs).toBe(0);

    game.handleKey('l', 1000);
    setClock(1500);
    expect(game.view.elapsedMs).toBe(500);

    game.handleKey('l', 2000);
    game.handleKey('l', 4000);
    setClock(9000);

    expect(completed).toEqual([3000]);
    expect(game.view.elapsedMs).toBe(3000);
  });
});

describe('chase in the game', () => {
  const chaseLevel = (): LevelData => ({
    ...level('1.1', ['#######', '#@    #', '#######']),
    goal: { kind: 'chase', patrols: [{ at: [1, 3], route: [[1, 6]] }] },
  });

  function chaseGame(room?: { markers: string[]; glitchAt: [number, number] }) {
    const animator = createAnimator({ reducedMotion: false });
    const data = {
      ...chaseLevel(),
      legend: { S: { name: 'Warden', lines: ['Careful.'] } },
    };
    const game = createGame({
      levels: [
        room
          ? {
              ...data,
              markers: room.markers,
              text: room.markers,
              goal: {
                kind: 'chase',
                patrols: [{ at: room.glitchAt, route: [[1, 6]] }],
              },
            }
          : data,
      ],
      animator,
      renderer: { setLevel: () => {} },
      now: () => 0,
      later: () => {},
      wake: () => {},
    });
    return { game, animator };
  }

  it('exposes the glitch as a hazard', () => {
    const { game } = chaseGame();

    expect(game.hazards).toEqual([{ row: 1, col: 3 }]);
  });

  it('flags a catch, restarts the room and clears the flag on the next key', () => {
    const { game, animator } = chaseGame();

    game.handleKey('l', 0);
    game.handleKey('l', 1);

    expect(game.view.caught).toBe(true);
    expect(animator.cursor).toEqual({ x: 1, y: 1 });
    expect(game.view.keystrokes).toBe(2);

    game.handleKey('h', 2);
    expect(game.view.caught).toBe(false);
  });

  it('keeps the glitch still until the first key and then runs its own clock', () => {
    const { game } = chaseGame();

    expect(game.nextTickIn(0)).toBeUndefined();

    game.handleKey('h', 100);
    expect(game.nextTickIn(100)).toBe(GLITCH_STEP_MS);
    expect(game.nextTickIn(100 + GLITCH_STEP_MS - 1)).toBe(1);
  });

  it('does not move the glitch before its time is up', () => {
    const { game } = chaseGame();
    game.handleKey('h', 0);

    game.tick(GLITCH_STEP_MS - 1);

    expect(game.hazards).toEqual([{ row: 1, col: 3 }]);
  });

  it('moves the glitch with no key pressed and schedules the next step', () => {
    const { game } = chaseGame({
      markers: ['#########', '#@      #', '#########'],
      glitchAt: [1, 4],
    });
    game.handleKey('h', 0);

    game.tick(GLITCH_STEP_MS);

    expect(game.hazards).toEqual([{ row: 1, col: 3 }]);
    expect(game.nextTickIn(GLITCH_STEP_MS)).toBe(GLITCH_STEP_MS);
  });

  it('pauses the clock while a dialogue is open', () => {
    const { game } = chaseGame({
      markers: ['#########', '#@S     #', '#########'],
      glitchAt: [1, 4],
    });
    game.handleKey('l', 0);

    expect(game.view.dialogue).toBeDefined();
    expect(game.nextTickIn(0)).toBeUndefined();

    game.tick(10 * GLITCH_STEP_MS);
    expect(game.hazards).toEqual([{ row: 1, col: 4 }]);

    game.handleKey('h', 5000);
    expect(game.nextTickIn(5000)).toBe(GLITCH_STEP_MS);
  });

  it('catches a cursor that stands still and waits for a key before the clock restarts', () => {
    const { game, animator } = chaseGame({
      markers: ['#####', '#@  #', '#####'],
      glitchAt: [1, 2],
    });
    game.handleKey('h', 0);

    game.tick(GLITCH_STEP_MS);

    expect(game.view.caught).toBe(true);
    expect(animator.cursor).toEqual({ x: 1, y: 1 });
    expect(game.hazards).toEqual([{ row: 1, col: 2 }]);
    expect(game.nextTickIn(GLITCH_STEP_MS)).toBeUndefined();
  });
});

describe('backdrop', () => {
  it('tells the renderer which backdrop the level asks for', () => {
    const backdrops: (string | undefined)[] = [];
    createGame({
      levels: [
        { ...level('1.1', ['@*']), backdrop: 'sun' },
        { ...level('2.1', ['@*']), backdrop: 'mercury' },
      ],
      animator: createAnimator({ reducedMotion: false }),
      startAt: '2.1',
      renderer: {
        setLevel: (_room, _layout, backdrop) => backdrops.push(backdrop),
      },
      now: () => 0,
      later: () => {},
      wake: () => {},
    });

    expect(backdrops).toEqual(['mercury']);
  });

  it('tells the renderer which keys the level hands over', () => {
    const introduced: (readonly string[])[] = [];
    createGame({
      levels: [level('1.1', ['@*']), level('1.2', ['@*'])],
      animator: createAnimator({ reducedMotion: false }),
      renderer: {
        setLevel: (_room, _layout, _world, keys) => introduced.push(keys),
      },
      now: () => 0,
      later: () => {},
      wake: () => {},
    });

    expect(introduced).toEqual([['h', 'j', 'k', 'l']]);
  });
});

describe('sequence in the game', () => {
  const sequenceLevel = (): LevelData => ({
    ...level('1.1', ['@    ', '     ']),
    goal: {
      kind: 'sequence',
      targets: [
        [0, 2],
        [1, 2],
      ],
    },
  });

  function sequenceGame() {
    const animator = createAnimator({ reducedMotion: false });
    const game = createGame({
      levels: [sequenceLevel()],
      animator,
      renderer: { setLevel: () => {} },
      now: () => 0,
      later: () => {},
      wake: () => {},
    });
    return { game, animator };
  }

  it('exposes the current target and the progress', () => {
    const { game } = sequenceGame();

    expect(game.targets).toEqual([{ row: 0, col: 2 }]);
    expect(game.view.progress).toEqual({ done: 0, total: 2 });
    expect(game.view.room).toBeUndefined();
  });

  it('pops a reached target and moves on to the next one', () => {
    const { game, animator } = sequenceGame();

    game.handleKey('l', 0);
    game.handleKey('l', 1);

    expect(animator.pops).toHaveLength(1);
    expect(game.targets).toEqual([{ row: 1, col: 2 }]);
    expect(game.view.progress).toEqual({ done: 1, total: 2 });
    expect(game.view.status).toBe('playing');
  });

  it('reports the room number on a level with rooms', () => {
    const { game } = roomsGame();

    expect(game.view.room).toEqual({ number: 1, total: 2 });
    game.handleKey('l', 0);
    expect(game.view.room).toEqual({ number: 2, total: 2 });
  });
});

describe('game with a changing board', () => {
  function boss() {
    const drawn: { text: string; walls: number }[] = [];
    const data: LevelData = {
      ...level('3.9', ['@   *', '     ']),
      type: 'boss',
      introduces: ['h', 'l'],
      text: ['abcde', 'fghij'],
      goal: { kind: 'fall', speed: 1 },
    };
    const game = createGame({
      levels: [data],
      animator: createAnimator({ reducedMotion: false }),
      renderer: {
        setLevel: (room, layout) =>
          drawn.push({ text: room.text.join('|'), walls: layout.walls.length }),
      },
      now: () => 500,
      later: () => {},
      wake: () => {},
    });
    return { game, drawn };
  }

  it('hands the renderer the changed board after a shift', () => {
    const { game, drawn } = boss();
    drawn.length = 0;

    game.handleKey('l', 500);

    expect(drawn).toEqual([{ text: 'abcde|fghij', walls: 2 }]);
  });

  it('shows the original board again after a catch', () => {
    const { game, drawn } = boss();

    game.handleKey('l', 500);
    drawn.length = 0;
    game.handleKey('h', 500);

    expect(game.view.caught).toBe(true);
    expect(drawn.at(-1)).toEqual({ text: 'abcde|fghij', walls: 0 });
  });
});

describe('editing in the game', () => {
  function editingGame() {
    const stages: string[][] = [];
    const animator = createAnimator({ reducedMotion: false });
    const game = createGame({
      levels: [
        {
          id: '4.1',
          name: 'Test',
          type: 'intro',
          introduces: ['j', 'x', 'dd'],
          text: ['abcdef', '%%%', 'gh%'],
          markers: ['@     ', '   ', '   '],
          goal: { kind: 'clear', glitch: '%' },
          par: 'jddjx',
        },
      ],
      animator,
      renderer: { setLevel: (room) => stages.push([...room.text]) },
      listener: {
        levelStarted: () => {},
        levelCompleted: () => {},
        changed: () => {},
      },
      now: () => 0,
      later: () => {},
      wake: () => {},
    });
    return { game, animator, stages };
  }

  it('redraws the board after an edit and keeps its size', () => {
    const { game, stages } = editingGame();

    game.handleKey('j', 0);
    game.handleKey('d', 0);
    game.handleKey('d', 0);

    expect(stages.at(-1)).toEqual(['abcdef', 'gh%', '']);
  });

  it('keeps the board as wide as it was when the longest line goes', () => {
    const { game, stages } = editingGame();

    game.handleKey('d', 0);
    game.handleKey('d', 0);

    expect(stages.at(-1)?.[0]).toHaveLength(6);
  });

  it('lists the glitch cells as hazards and glides the cursor after an edit', () => {
    const { game, animator } = editingGame();

    expect(game.hazards).toEqual([
      { row: 1, col: 0 },
      { row: 1, col: 1 },
      { row: 1, col: 2 },
      { row: 2, col: 2 },
    ]);
    game.handleKey('j', 0);
    game.handleKey('d', 0);
    game.handleKey('d', 0);
    animator.update(10_000);

    expect(animator.cursor).toEqual({ x: 0, y: 1 });
    expect(game.hazards).toEqual([{ row: 1, col: 2 }]);
  });
});
