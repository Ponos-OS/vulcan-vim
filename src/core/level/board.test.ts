import { describe, expect, it } from 'vitest';

import { createState } from '../engine.ts';
import { applyEdits, isBlocked } from './board.ts';
import type { LevelLayout } from './types.ts';

const layout: LevelLayout = {
  start: { row: 0, col: 0 },
  walls: [],
  goal: undefined,
  coins: [],
  npcs: new Map(),
};

describe('applyEdits', () => {
  const engine = createState(['abc', 'de']);

  it('replaces text and closes cells, keeping layout walls in step', () => {
    const board = applyEdits(engine, layout, [
      { at: { row: 0, col: 1 }, char: 'X' },
      { at: { row: 1, col: 0 }, wall: true },
    ]);

    expect(board.engine.lines).toEqual(['aXc', 'de']);
    expect(board.engine.blocked.has('1,0')).toBe(true);
    expect(board.layout.walls).toEqual([{ row: 1, col: 0 }]);
    expect(board.changed).toHaveLength(2);
  });

  it('opens a closed cell', () => {
    const closed = applyEdits(engine, layout, [
      { at: { row: 0, col: 2 }, wall: true },
    ]);
    const opened = applyEdits(closed.engine, closed.layout, [
      { at: { row: 0, col: 2 }, wall: false },
    ]);

    expect(opened.engine.blocked.size).toBe(0);
    expect(opened.layout.walls).toEqual([]);
  });

  it('ignores edits outside the board and returns the same objects when nothing changed', () => {
    const board = applyEdits(engine, layout, [
      { at: { row: 5, col: 0 }, wall: true },
      { at: { row: 1, col: 2 }, char: 'Z' },
      { at: { row: 0, col: -1 }, wall: true },
    ]);

    expect(board.changed).toEqual([]);
    expect(board.engine).toBe(engine);
    expect(board.layout).toBe(layout);
  });

  it('tells when the cursor stands on a closed cell', () => {
    const board = applyEdits(engine, layout, [
      { at: { row: 0, col: 0 }, wall: true },
    ]);

    expect(isBlocked(board.engine)).toBe(true);
    expect(isBlocked(engine)).toBe(false);
  });
});
