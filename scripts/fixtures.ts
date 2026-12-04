import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  buffers,
  cases,
  editBuffers,
  editCases,
  type FixtureCase,
} from '../tests/fixtures/cases.ts';

interface Recorded {
  cursor: [number, number];
  lines: string[];
}

const dir = mkdtempSync(join(tmpdir(), 'vulcan-vim-fixtures-'));

function record(
  name: string,
  inputBuffers: Record<string, string[]>,
  inputCases: FixtureCase[],
): Recorded[] {
  const input = join(dir, `${name}-input.json`);
  const output = join(dir, `${name}-output.json`);
  writeFileSync(
    input,
    JSON.stringify({ buffers: inputBuffers, cases: inputCases }),
  );
  const run = spawnSync(
    'nvim',
    [
      '--headless',
      '-u',
      'NONE',
      '-i',
      'NONE',
      '-n',
      '-l',
      'scripts/run-cases.lua',
      input,
      output,
    ],
    { stdio: 'inherit' },
  );
  if (run.error || run.status !== 0) {
    console.error(
      'Running Neovim failed. It must be installed and be version 0.9 or newer.',
    );
    process.exit(1);
  }
  return JSON.parse(readFileSync(output, 'utf8'));
}

function write(
  file: string,
  inputBuffers: Record<string, string[]>,
  inputCases: FixtureCase[],
  results: Recorded[],
  describe: (result: Recorded) => object,
): void {
  const lines = inputCases.map((testCase, index) =>
    JSON.stringify({
      ...testCase,
      ...describe(results[index] as Recorded),
    }),
  );
  writeFileSync(
    file,
    `{\n"buffers": ${JSON.stringify(inputBuffers)},\n"cases": [\n${lines.join(',\n')}\n]\n}\n`,
  );
  console.log(`Wrote ${inputCases.length} cases to ${file}`);
}

write(
  'tests/fixtures/motions.json',
  buffers,
  cases,
  record('motions', buffers, cases),
  ({ cursor }) => ({ to: cursor }),
);
write(
  'tests/fixtures/edits.json',
  editBuffers,
  editCases,
  record('edits', editBuffers, editCases),
  ({ cursor, lines }) => ({ to: cursor, lines }),
);
