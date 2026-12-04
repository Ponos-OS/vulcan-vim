import { describe, expect, it } from 'vitest';

import { play, startLevel } from '../play.ts';
import type { GoalData, LevelData } from '../types.ts';
import { validateLevel } from '../validate.ts';

const keys = new Set(['h', 'j', 'k', 'l', 'w', 'x', 'd', 'dd', 'u', 'Ctrl-r']);

function level(text: string[], goal: Partial<GoalData> = {}): LevelData {
  return {
    id: '4.1',
    name: 'Test',
    type: 'puzzle',
    introduces: [],
    text,
    markers: text.map((line, row) =>
      row === 0 ? '@'.padEnd(line.length) : ' '.repeat(line.length),
    ),
    goal: { kind: 'clear', glitch: '%', ...goal },
    par: 'x',
  };
}

function run(data: LevelData, pressed: readonly string[]) {
  let session = startLevel(data, keys);
  for (const key of pressed) {
    session = play(session, key).session;
  }
  return session;
}

describe('clear', () => {
  it('completes when the last glitch cell is gone', () => {
    const data = level(['a%b']);

    expect(run(data, ['l']).status).toBe('playing');
    expect(run(data, ['l', 'x']).status).toBe('complete');
  });

  it('catches the player as soon as text that was not glitch is lost', () => {
    const data = level(['a%', 'keep this', '%']);

    let session = startLevel(data, keys);
    for (const key of 'lxj') {
      session = play(session, key).session;
    }
    const result = play(session, 'd');
    const caught = play(result.session, 'd');

    expect(caught.events).toContainEqual({ type: 'caught' });
    expect(caught.session.engine.lines).toEqual(['a%', 'keep this', '%']);
    expect(caught.session.status).toBe('playing');
    expect(run(data, [...'lxjjx']).status).toBe('complete');
  });

  it('lets a forgiving level keep going and recover with undo', () => {
    const data = level(['%', 'keep', '%'], { forgiving: true });

    const mistake = run(data, ['j', 'd', 'd', 'k', 'x']);
    expect(mistake.status).toBe('playing');
    expect(
      run(data, ['j', 'd', 'd', 'u', 'k', 'x', 'j', 'j', 'x']).status,
    ).toBe('complete');
  });

  it('ignores spaces the delete took along', () => {
    const data = level(['a %% b']);

    expect(run(data, [...'lldw']).status).toBe('complete');
  });

  it('can ask for an undo and a redo before it opens', () => {
    const data = level(['%'], { needs: ['undo', 'redo'] });

    expect(run(data, ['x']).status).toBe('playing');
    expect(run(data, ['x', 'u', 'Ctrl-r']).status).toBe('complete');
  });

  it('draws the glitch cells as hazards and follows the text', () => {
    const data = level(['a%b%']);
    const session = run(data, ['l', 'x']);

    expect(session.status).toBe('playing');
    expect(play(session, 'l').session.goal).toMatchObject({
      cells: [{ row: 0, col: 2 }],
    });
  });

  it('is validated: a glitch character and something to clear', () => {
    expect(validateLevel(level(['abc']))).toEqual([
      '4.1: clear needs at least one "%" in the text',
    ]);
    expect(validateLevel(level(['a%'], { glitch: '%%' }))).toEqual([
      '4.1: clear needs a one-character "glitch"',
    ]);
    expect(validateLevel(level(['a%'], { needs: ['dance'] }))).toEqual([
      '4.1: clear "needs" may only list "undo" and "redo"',
    ]);
    expect(validateLevel(level(['a%'], { forgiving: 'yes' }))).toEqual([
      '4.1: clear "forgiving" must be a boolean',
    ]);
    expect(validateLevel(level(['a%']))).toEqual([]);
  });
});
