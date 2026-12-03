import { describe, expect, it } from 'vitest';

import { keypadCells } from './keypad.ts';

const size = { rows: 5, cols: 9 };
const start = { row: 2, col: 4 };

describe('keypadCells', () => {
  it('puts each direction key next to the start, like the arrows of a keypad', () => {
    expect(keypadCells(start, ['h', 'j', 'k', 'l'], size)).toEqual([
      { key: 'h', row: 2, col: 3 },
      { key: 'j', row: 3, col: 4 },
      { key: 'k', row: 1, col: 4 },
      { key: 'l', row: 2, col: 5 },
    ]);
  });

  it('ignores keys that are not hjkl', () => {
    expect(keypadCells(start, ['w', 'x'], size)).toEqual([]);
  });

  it('only shows the keys the level hands over', () => {
    expect(keypadCells(start, ['l'], size)).toEqual([
      { key: 'l', row: 2, col: 5 },
    ]);
  });

  it('drops cells that fall outside the board', () => {
    expect(keypadCells({ row: 0, col: 0 }, ['h', 'j', 'k', 'l'], size)).toEqual(
      [
        { key: 'j', row: 1, col: 0 },
        { key: 'l', row: 0, col: 1 },
      ],
    );
  });
});
