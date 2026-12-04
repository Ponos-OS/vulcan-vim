import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { SUPPORTED_COMMANDS } from '../src/core/commands.ts';
import { createState, step } from '../src/core/engine.ts';
import { parseKeys } from '../src/core/level/keys.ts';
import { editBuffers, editCases, type FixtureCase } from './fixtures/cases.ts';

interface RecordedCase extends FixtureCase {
  to: [number, number];
  lines: string[];
}

const recorded: { buffers: typeof editBuffers; cases: RecordedCase[] } =
  JSON.parse(
    readFileSync(new URL('./fixtures/edits.json', import.meta.url), 'utf8'),
  );
const rules = { allowedKeys: SUPPORTED_COMMANDS };

describe('edits against recorded Neovim results', () => {
  it('has a recording for exactly the cases in cases.ts, run `pnpm fixtures` otherwise', () => {
    expect(recorded.buffers).toEqual(editBuffers);
    expect(
      recorded.cases.map(({ to: _to, lines: _lines, ...rest }) => rest),
    ).toEqual(editCases);
  });

  it.each(
    recorded.cases.map(
      (testCase) => [describeCase(testCase), testCase] as const,
    ),
  )('%s', (_name, { buffer, at, commands, to, lines }) => {
    let state = createState(editBuffers[buffer] ?? [], {
      cursor: { row: at[0], col: at[1] },
    });
    for (const command of commands) {
      const keys = parseKeys(command);
      if (!keys.ok) {
        expect.unreachable(keys.error.message);
      }
      for (const key of keys.value) {
        state = step(state, key, rules).state;
      }
    }

    expect([...state.lines]).toEqual(lines);
    expect([state.cursor.row, state.cursor.col]).toEqual(to);
  });
});

function describeCase({ buffer, at, commands }: FixtureCase): string {
  return `${buffer} @${at[0]}:${at[1]} ${commands.join(' ')}`;
}
