import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { buffers, cases } from '../tests/fixtures/cases.ts';

const dir = mkdtempSync(join(tmpdir(), 'vulcan-vim-fixtures-'));
const input = join(dir, 'input.json');
const output = join(dir, 'output.json');
writeFileSync(input, JSON.stringify({ buffers, cases }));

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

const results: [number, number][] = JSON.parse(readFileSync(output, 'utf8'));
const lines = cases.map((testCase, index) =>
  JSON.stringify({ ...testCase, to: results[index] }),
);
writeFileSync(
  'tests/fixtures/motions.json',
  `{\n"buffers": ${JSON.stringify(buffers)},\n"cases": [\n${lines.join(',\n')}\n]\n}\n`,
);
console.log(`Wrote ${cases.length} cases`);
