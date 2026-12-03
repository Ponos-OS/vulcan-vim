import { describe, expect, it } from 'vitest';

import type { LevelData } from './types.ts';
import { allowedKeys } from './unlocks.ts';

function level(id: string, introduces: string[], lock?: string[]): LevelData {
  return {
    id,
    name: 'Test',
    type: 'intro',
    introduces,
    lock,
    text: [],
    markers: [],
    goal: { kind: 'reach' },
    par: 'l',
  };
}

const levels = [
  level('1.1', ['l']),
  level('1.2', ['h', 'j']),
  level('1.3', [], ['l']),
];

describe('allowedKeys', () => {
  it('includes the level itself but not later levels', () => {
    expect([...allowedKeys(levels, 0)]).toEqual(['l']);
    expect([...allowedKeys(levels, 1)].sort()).toEqual(['h', 'j', 'l']);
  });

  it('removes keys the level locks', () => {
    expect([...allowedKeys(levels, 2)].sort()).toEqual(['h', 'j']);
  });
});

describe('allowedKeys across worlds', () => {
  const worlds = [
    level('1.1', ['h', 'j', 'k', 'l']),
    level('2.1', ['w'], ['l']),
    level('2.2', ['b']),
    level('3.1', ['$'], ['l', 'w']),
  ];

  it('carries earlier worlds keys into later worlds', () => {
    expect([...allowedKeys(worlds, 2)].sort()).toEqual([
      'b',
      'h',
      'j',
      'k',
      'l',
      'w',
    ]);
  });

  it('applies a lock only to its own level', () => {
    expect([...allowedKeys(worlds, 1)].sort()).toEqual(['h', 'j', 'k', 'w']);
    expect([...allowedKeys(worlds, 3)].sort()).toEqual([
      '$',
      'b',
      'h',
      'j',
      'k',
    ]);
  });
});
