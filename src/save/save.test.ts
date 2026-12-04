import { describe, expect, it } from 'vitest';

import { ok } from '../core/result.ts';
import {
  DEFAULT_NAME,
  MAX_NAME_LENGTH,
  isUnlocked,
  newSave,
  parseSave,
  recordClear,
  rename,
  resumeLevel,
  sanitizeName,
  setCurrent,
} from './save.ts';

describe('newSave', () => {
  it('starts on the first level with the default name', () => {
    expect(newSave()).toEqual({
      version: 1,
      name: 'hjkl Enjoyer',
      current: '1.1',
      levels: {},
    });
  });
});

describe('sanitizeName', () => {
  it('trims and falls back to the default when empty', () => {
    expect(sanitizeName('  Ada  ')).toBe('Ada');
    expect(sanitizeName('   ')).toBe(DEFAULT_NAME);
  });

  it('limits the length', () => {
    const long = 'x'.repeat(MAX_NAME_LENGTH + 10);

    expect(sanitizeName(long)).toHaveLength(MAX_NAME_LENGTH);
  });
});

describe('updates', () => {
  it('renames and moves the current level without mutating', () => {
    const save = newSave();

    expect(rename(save, ' Bo ').name).toBe('Bo');
    expect(setCurrent(save, '1.3').current).toBe('1.3');
    expect(save).toEqual(newSave());
  });

  it('records a first clear', () => {
    const save = recordClear(newSave(), '1.1', 9, 2);

    expect(save.levels['1.1']).toEqual({ stars: 2, best: 9 });
  });

  it('only improves stars and best keystrokes on a replay', () => {
    let save = recordClear(newSave(), '1.1', 9, 2);
    save = recordClear(save, '1.1', 12, 1);
    expect(save.levels['1.1']).toEqual({ stars: 2, best: 9 });

    save = recordClear(save, '1.1', 8, 3);
    expect(save.levels['1.1']).toEqual({ stars: 3, best: 8 });
  });
});

describe('best time', () => {
  it('is stored only when the level was timed', () => {
    const untimed = recordClear(newSave(), '1.1', 9, 2);
    const timed = recordClear(newSave(), '1.6', 31, 3, 24500);

    expect(untimed.levels['1.1']).toEqual({ stars: 2, best: 9 });
    expect(timed.levels['1.6']).toEqual({ stars: 3, best: 31, time: 24500 });
  });

  it('only gets faster on a replay', () => {
    let save = recordClear(newSave(), '1.6', 31, 3, 24500);
    save = recordClear(save, '1.6', 40, 1, 30000);
    expect(save.levels['1.6']?.time).toBe(24500);

    save = recordClear(save, '1.6', 31, 3, 20100);
    expect(save.levels['1.6']?.time).toBe(20100);
  });

  it('survives a round trip and rejects a bad value', () => {
    const save = recordClear(newSave(), '1.6', 31, 3, 24500);
    expect(parseSave(JSON.stringify(save))).toEqual(ok(save));

    const bad = JSON.stringify({
      ...save,
      levels: { '1.6': { stars: 3, best: 31, time: -5 } },
    });
    expect(parseSave(bad).ok).toBe(false);
  });
});

describe('isUnlocked', () => {
  const ids = ['1.1', '1.2', '1.3'];

  it('always opens the first level', () => {
    expect(isUnlocked(ids, newSave(), '1.1')).toBe(true);
  });

  it('opens a level once the one before it is cleared', () => {
    const save = recordClear(newSave(), '1.1', 3, 3);

    expect(isUnlocked(ids, save, '1.2')).toBe(true);
    expect(isUnlocked(ids, save, '1.3')).toBe(false);
  });

  it('opens the first level of the next world after the last of the previous', () => {
    const across = ['1.6', '1.7', '2.1', '2.2'];
    const save = recordClear(newSave(), '1.6', 5, 3);

    expect(isUnlocked(across, save, '2.1')).toBe(false);
    expect(isUnlocked(across, recordClear(save, '1.7', 5, 3), '2.1')).toBe(
      true,
    );
  });

  it('rejects unknown levels', () => {
    expect(isUnlocked(ids, newSave(), '9.9')).toBe(false);
  });
});

describe('parseSave', () => {
  it('round-trips a save', () => {
    const save = recordClear(rename(newSave(), 'Ada'), '1.1', 8, 3);

    expect(parseSave(JSON.stringify(save))).toEqual(ok(save));
  });

  it.each([
    ['missing', null],
    ['not json', '{oops'],
    ['not an object', '[]'],
    ['unknown version', '{"version":2,"name":"a","current":"1.1","levels":{}}'],
    ['bad name', '{"version":1,"name":3,"current":"1.1","levels":{}}'],
    ['bad levels', '{"version":1,"name":"a","current":"1.1","levels":[]}'],
    [
      'bad record',
      '{"version":1,"name":"a","current":"1.1","levels":{"1.1":{"stars":9,"best":3}}}',
    ],
    [
      'bad best',
      '{"version":1,"name":"a","current":"1.1","levels":{"1.1":{"stars":1,"best":0}}}',
    ],
  ])('rejects %s', (_label, raw) => {
    expect(parseSave(raw).ok).toBe(false);
  });

  it('cleans an overlong stored name', () => {
    const raw = JSON.stringify({ ...newSave(), name: ' '.repeat(3) });

    const result = parseSave(raw);

    expect(result.ok && result.value.name).toBe(DEFAULT_NAME);
  });
});

describe('resumeLevel', () => {
  const ids = ['1.1', '1.2', '2.1', '2.2', '3.1'];
  const at = (current: string, ...cleared: string[]) => ({
    ...newSave(),
    current,
    levels: Object.fromEntries(
      cleared.map((id) => [id, { stars: 1 as const, best: 3 }]),
    ),
  });

  it('resumes the saved level when it belongs to the world', () => {
    expect(resumeLevel(ids, at('2.2', '1.1', '1.2', '2.1'), 2)).toBe('2.2');
  });

  it('goes to the first level not cleared yet in another world', () => {
    expect(resumeLevel(ids, at('2.1', '1.1'), 1)).toBe('1.2');
  });

  it('goes to the first level of a fully cleared world', () => {
    expect(resumeLevel(ids, at('2.1', '1.1', '1.2'), 1)).toBe('1.1');
  });

  it('is undefined for a world without levels', () => {
    expect(resumeLevel(ids, newSave(), 7)).toBeUndefined();
  });
});
