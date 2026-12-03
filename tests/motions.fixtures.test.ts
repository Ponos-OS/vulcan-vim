import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { SUPPORTED_COMMANDS } from '../src/core/commands.ts';
import { createState, step } from '../src/core/engine.ts';
import { buffers, cases, type FixtureCase } from './fixtures/cases.ts';

interface RecordedCase extends FixtureCase {
  to: [number, number];
}

const recorded: { buffers: typeof buffers; cases: RecordedCase[] } = JSON.parse(
  readFileSync(new URL('./fixtures/motions.json', import.meta.url), 'utf8'),
);
const rules = { allowedKeys: SUPPORTED_COMMANDS };

describe('motions against recorded Neovim results', () => {
  it('has a recording for exactly the cases in cases.ts, run `pnpm fixtures` otherwise', () => {
    expect(recorded.buffers).toEqual(buffers);
    expect(recorded.cases.map(({ to: _to, ...rest }) => rest)).toEqual(cases);
  });

  it.each(
    recorded.cases.map(
      (testCase) => [describeCase(testCase), testCase] as const,
    ),
  )('%s', (_name, { buffer, at, commands, to }) => {
    let state = createState(buffers[buffer] ?? [], {
      cursor: { row: at[0], col: at[1] },
    });
    for (const key of commands.flatMap((command) => [...command])) {
      state = step(state, key, rules).state;
    }

    expect([state.cursor.row, state.cursor.col]).toEqual(to);
  });
});

function describeCase({ buffer, at, commands }: FixtureCase): string {
  return `${buffer} @${at[0]}:${at[1]} ${commands.join(' ')}`;
}
