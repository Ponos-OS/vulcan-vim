import { describe, expect, it } from 'vitest';

import { SUPPORTED_COMMANDS } from './commands.ts';
import { createState, step, type StateOptions } from './engine.ts';
import type { EngineEvent, EngineState, Key, Rules } from './types.ts';

const everything: Rules = { allowedKeys: SUPPORTED_COMMANDS };

function play(
  lines: string[],
  keys: Key[],
  options: StateOptions & { rules?: Rules } = {},
): { state: EngineState; events: EngineEvent[] } {
  let state = createState(lines, options);
  const events: EngineEvent[] = [];
  for (const key of keys) {
    const result = step(state, key, options.rules ?? everything);
    state = result.state;
    events.push(...result.events);
  }
  return { state, events };
}

describe('hjkl', () => {
  it('stays on the last character of a line', () => {
    const { state, events } = play(['abc'], ['l', 'l', 'l']);

    expect(state.cursor).toEqual({ row: 0, col: 2 });
    expect(events.at(-1)).toEqual({ type: 'bumped', at: { row: 0, col: 2 } });
  });

  it('remembers the wanted column across short lines', () => {
    const { state } = play(['abcd', 'ab', 'abcd'], ['l', 'l', 'l', 'j', 'j']);

    expect(state.cursor).toEqual({ row: 2, col: 3 });
  });

  it('keeps the end of line wanted after $', () => {
    const { state } = play(['abcdef', 'ab', 'abcd'], ['$', 'j', 'j']);

    expect(state.cursor).toEqual({ row: 2, col: 3 });
  });

  it('reports a move with its origin and destination', () => {
    const { events } = play(['abc'], ['l']);

    expect(events).toEqual([
      { type: 'moved', from: { row: 0, col: 0 }, to: { row: 0, col: 1 } },
    ]);
  });
});

describe('counts', () => {
  it('repeats a motion', () => {
    expect(play(['abcdef'], ['3', 'l']).state.cursor.col).toBe(3);
  });

  it('reads multi-digit counts, with 0 continuing the count', () => {
    expect(play(['a'.repeat(30)], ['1', '0', 'l']).state.cursor.col).toBe(10);
  });

  it('treats a leading 0 as the line-start motion', () => {
    expect(play(['abcdef'], ['3', 'l', '0']).state.cursor.col).toBe(0);
  });

  it('clears the count after the command', () => {
    expect(play(['abcdef'], ['2', 'l', 'l']).state.cursor.col).toBe(3);
  });
});

describe('pending input', () => {
  it('cancels a count with Esc', () => {
    expect(play(['abcdef'], ['3', 'Esc', 'l']).state.cursor.col).toBe(1);
  });

  it('cancels a pending find with Esc', () => {
    const { state, events } = play(['a,b'], ['f', 'Esc', 'l']);

    expect(state.cursor.col).toBe(1);
    expect(events.some((event) => event.type === 'invalid')).toBe(false);
  });

  it('rejects an unknown g command', () => {
    const { state, events } = play(['abc'], ['g', 'z', 'l']);

    expect(events[0]).toEqual({ type: 'invalid', key: 'gz' });
    expect(state.cursor.col).toBe(1);
  });

  it('rejects an unknown key', () => {
    expect(play(['abc'], ['z']).events).toEqual([
      { type: 'invalid', key: 'z' },
    ]);
  });
});

describe('locked keys', () => {
  const noL: Rules = { allowedKeys: new Set(['h', 'j', 'k']) };

  it('ignores a key outside the allowed set and says so', () => {
    const { state, events } = play(['abc'], ['l'], { rules: noL });

    expect(state.cursor.col).toBe(0);
    expect(events).toEqual([{ type: 'locked', key: 'l' }]);
  });

  it('locks two-key commands by their full name', () => {
    const rules: Rules = { allowedKeys: new Set(['w']) };

    expect(play(['ab cd'], ['g', 'e'], { rules }).events).toEqual([
      { type: 'locked', key: 'ge' },
    ]);
  });

  it('locks find commands before they take their target', () => {
    const { state, events } = play(['a,b'], ['f', ','], { rules: noL });

    expect(events[0]).toEqual({ type: 'locked', key: 'f' });
    expect(state.pending).toEqual({});
  });

  it('locks counts when the digit is not allowed', () => {
    const rules: Rules = { allowedKeys: new Set(['l']) };

    expect(play(['abcdef'], ['3', 'l'], { rules }).events[0]).toEqual({
      type: 'locked',
      key: '3',
    });
  });
});

describe('find', () => {
  it('jumps to a character and repeats forward and backward', () => {
    const lines = ['a,b,c,d'];

    expect(play(lines, ['f', ',']).state.cursor.col).toBe(1);
    expect(play(lines, ['f', ',', ';']).state.cursor.col).toBe(3);
    expect(play(lines, ['f', ',', ';', ',']).state.cursor.col).toBe(1);
  });

  it('skips an adjacent match when repeating a till motion', () => {
    const { state } = play(['ab,cd,ef'], ['t', ',', ';']);

    expect(state.cursor.col).toBe(4);
  });

  it('does not move when the character is missing', () => {
    const { state, events } = play(['abc'], ['f', 'x']);

    expect(state.cursor.col).toBe(0);
    expect(events).toEqual([{ type: 'bumped', at: { row: 0, col: 0 } }]);
  });

  it('rejects a repeat with nothing to repeat', () => {
    expect(play(['abc'], [';']).events).toEqual([
      { type: 'invalid', key: ';' },
    ]);
  });
});

describe('blocked cells', () => {
  it('stops a motion before a wall and reports the bump', () => {
    const { state, events } = play(['abcd'], ['3', 'l'], {
      blocked: [{ row: 0, col: 2 }],
    });

    expect(state.cursor.col).toBe(1);
    expect(events.at(-1)).toEqual({ type: 'bumped', at: { row: 0, col: 1 } });
  });

  it('does not let w jump over a gap', () => {
    const { state } = play(['ab  cd'], ['w'], {
      blocked: [
        { row: 0, col: 2 },
        { row: 0, col: 3 },
      ],
    });

    expect(state.cursor.col).toBe(1);
  });

  it('stops $ before a wall', () => {
    expect(
      play(['abcd'], ['$'], { blocked: [{ row: 0, col: 3 }] }).state.cursor.col,
    ).toBe(2);
  });

  it('stops a counted j at a wall in the column', () => {
    const { state } = play(['a', 'b', 'c'], ['2', 'j'], {
      blocked: [{ row: 1, col: 0 }],
    });

    expect(state.cursor.row).toBe(0);
  });

  it('lets motions pass cells that are not blocked', () => {
    const { state } = play(['abcd'], ['3', 'l'], {
      blocked: [{ row: 0, col: 3 }],
    });

    expect(state.cursor.col).toBe(2);
  });
});

describe('word motions', () => {
  it('moves by words, punctuation runs and big words', () => {
    const lines = ['foo.bar baz'];

    expect(play(lines, ['w']).state.cursor.col).toBe(3);
    expect(play(lines, ['W']).state.cursor.col).toBe(8);
    expect(play(lines, ['e']).state.cursor.col).toBe(2);
    expect(play(lines, ['$', 'b']).state.cursor.col).toBe(8);
    expect(play(lines, ['$', 'g', 'e']).state.cursor.col).toBe(6);
  });

  it('ends on the last character when w runs out of text', () => {
    expect(play(['foo bar'], ['$', 'b', 'w']).state.cursor.col).toBe(6);
  });

  it('treats an empty line as a word', () => {
    const { state } = play(['foo', '', 'bar'], ['w']);

    expect(state.cursor).toEqual({ row: 1, col: 0 });
  });
});

describe('editing', () => {
  function edit(lines: string[], keys: Key[], rules: Rules = everything) {
    return play(lines, keys, { rules });
  }

  it('x deletes the character under the cursor and reports the change', () => {
    const { state, events } = edit(['abc'], ['l', 'x']);

    expect(state.lines).toEqual(['ac']);
    expect(events).toContainEqual({ type: 'changed', by: 'edit' });
  });

  it('x does nothing on an empty line', () => {
    const { state, events } = edit([''], ['x']);

    expect(state.lines).toEqual(['']);
    expect(events).toEqual([{ type: 'bumped', at: { row: 0, col: 0 } }]);
  });

  it('dd keeps the buffer non-empty when the last line goes', () => {
    expect(edit(['only'], ['d', 'd']).state.lines).toEqual(['']);
  });

  it('d with a motion deletes what the motion covers', () => {
    expect(edit(['foo bar baz'], ['d', 'w']).state.lines).toEqual(['bar baz']);
    expect(edit(['foo, bar'], ['d', 't', ',']).state.lines).toEqual([', bar']);
    expect(edit(['foo bar'], ['w', 'd', '$']).state.lines).toEqual(['foo ']);
  });

  it('esc cancels a pending operator', () => {
    const { state } = edit(['abc'], ['d', 'Esc', 'l']);

    expect(state.lines).toEqual(['abc']);
    expect(state.cursor.col).toBe(1);
  });

  it('an operator followed by a key that is not a motion is invalid', () => {
    const { events } = edit(['abc'], ['d', 'x']);

    expect(events).toEqual([{ type: 'invalid', key: 'x' }]);
  });

  it('refuses to delete a blocked cell', () => {
    const { state, events } = play(['abc'], ['x'], {
      cursor: { row: 0, col: 1 },
      blocked: [{ row: 0, col: 1 }],
    });

    expect(state.lines).toEqual(['abc']);
    expect(events.at(-1)).toEqual({ type: 'bumped', at: { row: 0, col: 1 } });
  });

  it('moves the blocked rows up when lines above are deleted', () => {
    const { state } = play(['a', 'b', 'c'], ['d', 'd'], {
      blocked: [{ row: 2, col: 0 }],
    });

    expect([...state.blocked]).toEqual(['1,0']);
  });

  describe('locks', () => {
    const only = (...keys: Key[]): Rules => ({ allowedKeys: new Set(keys) });

    it('x needs x', () => {
      const { events } = edit(['abc'], ['x'], only('l'));

      expect(events).toEqual([{ type: 'locked', key: 'x' }]);
    });

    it('dd alone allows whole lines but not d with a motion', () => {
      const rules = only('dd', 'w');

      expect(edit(['a', 'b'], ['d', 'd'], rules).state.lines).toEqual(['b']);
      const motion = edit(['a b'], ['d', 'w'], rules);
      expect(motion.state.lines).toEqual(['a b']);
      expect(motion.events).toEqual([{ type: 'locked', key: 'd' }]);
    });

    it('d needs the motion to be allowed too', () => {
      const { events } = edit(['a b'], ['d', 'w'], only('d'));

      expect(events).toEqual([{ type: 'locked', key: 'w' }]);
    });

    it('u, Ctrl-r and . need to be unlocked', () => {
      const rules = only('x');
      const keys = ['u', 'Ctrl-r', '.'];

      expect(edit(['abc'], keys, rules).events).toEqual(
        keys.map((key) => ({ type: 'locked', key })),
      );
    });
  });

  describe('undo and redo', () => {
    it('u brings back the text and the cursor, Ctrl-r deletes it again', () => {
      const undone = edit(['hello'], ['l', 'l', 'x', 'u']);
      expect(undone.state.lines).toEqual(['hello']);
      expect(undone.state.cursor.col).toBe(2);

      const redone = edit(['hello'], ['l', 'l', 'x', 'u', 'Ctrl-r']);
      expect(redone.state.lines).toEqual(['helo']);
      expect(redone.events).toContainEqual({ type: 'changed', by: 'redo' });
    });

    it('undoes one command at a time, whole lines included', () => {
      const { state } = edit(['a', 'b', 'c'], ['d', 'd', 'x', 'u', 'u']);

      expect(state.lines).toEqual(['a', 'b', 'c']);
    });

    it('a new change drops what could have been redone', () => {
      const { state } = edit(['abc'], ['x', 'u', 'l', 'x', 'Ctrl-r']);

      expect(state.lines).toEqual(['ac']);
    });

    it('bumps when there is nothing to undo or redo', () => {
      expect(edit(['abc'], ['u']).events).toEqual([
        { type: 'bumped', at: { row: 0, col: 0 } },
      ]);
      expect(edit(['abc'], ['Ctrl-r']).events).toEqual([
        { type: 'bumped', at: { row: 0, col: 0 } },
      ]);
    });

    it('brings back the blocked cells with the lines', () => {
      const { state } = play(['a', 'b'], ['d', 'd', 'u'], {
        blocked: [{ row: 1, col: 0 }],
      });

      expect([...state.blocked]).toEqual(['1,0']);
    });
  });

  describe('dot', () => {
    it('repeats the last change, count and motion included', () => {
      expect(edit(['abcdef'], ['2', 'x', '.']).state.lines).toEqual(['ef']);
      expect(edit(['a b c d'], ['d', 'w', '.']).state.lines).toEqual(['c d']);
    });

    it('repeats an operator with a find, from where the cursor now is', () => {
      const { state } = edit(['a1, b2, c3,'], ['d', 't', ',', 'f', 'b', '.']);

      expect(state.lines).toEqual([', , c3,']);
    });

    it('is invalid before anything was changed', () => {
      expect(edit(['abc'], ['.']).events).toEqual([
        { type: 'invalid', key: '.' },
      ]);
    });

    it('is not a change of its own, so u undoes the repeated change only', () => {
      const { state } = edit(['abc'], ['x', '.', 'u']);

      expect(state.lines).toEqual(['bc']);
    });
  });
});
