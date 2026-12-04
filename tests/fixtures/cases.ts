export const buffers: Record<string, string[]> = {
  words: ['foo bar baz'],
  punctuation: ['foo.bar(baz)  qux', 'next-line here'],
  blanks: ['one two', '', 'three four', '   indented text', ''],
  separators: ['a,b,c,d', 'x=1; y=2'],
};

export interface FixtureCase {
  buffer: string;
  at: [row: number, col: number];
  commands: string[];
}

const singleCommands = [
  'h',
  'l',
  'j',
  'k',
  '3h',
  '3l',
  '2j',
  '2k',
  '0',
  '^',
  '$',
  '2$',
  'w',
  'W',
  'b',
  'B',
  'e',
  'E',
  'ge',
  'gE',
  '2w',
  '3w',
  '2W',
  '2b',
  '3b',
  '2B',
  '2e',
  '3e',
  '2E',
  '2ge',
  '2gE',
  'f,',
  'F,',
  't,',
  'T,',
  '2f,',
  '2F,',
  '2t,',
  '2T,',
  'fo',
  'Fo',
  'to',
  'To',
  'fz',
];

const sequences = [
  ['f,', ';'],
  ['f,', ';', ','],
  ['t,', ';'],
  ['t,', ';', ';'],
  ['T,', ';'],
  ['F,', ';', ','],
  ['2f,', ';'],
  ['fo', ';'],
  ['to', ';'],
  ['to', ','],
  ['$', 'j'],
  ['$', 'j', 'j'],
  ['2l', 'j', 'j'],
  ['3l', 'k', 'k'],
  ['w', 'j'],
  ['e', 'k'],
];

export const cases: FixtureCase[] = Object.entries(buffers).flatMap(
  ([buffer, lines]) =>
    lines.flatMap((line, row) =>
      positions(line.length).flatMap((col) =>
        [...singleCommands.map((command) => [command]), ...sequences].map(
          (commands) => ({
            buffer,
            at: [row, col] as [number, number],
            commands,
          }),
        ),
      ),
    ),
);

function positions(length: number): number[] {
  const last = Math.max(length - 1, 0);
  const sampled = Array.from({ length: last + 1 }, (_, col) => col).filter(
    (col) => col % 3 === 0 || col === last,
  );
  return sampled;
}

export const editBuffers: Record<string, string[]> = {
  words: ['foo bar baz'],
  punctuation: ['foo.bar(baz)  qux', 'next-line here'],
  lines: ['one two', '', 'three four', '   indented text', 'last'],
  separators: ['a,b,c,d', 'x=1; y=2'],
  single: ['only'],
};

const editCommands = [
  'x',
  '3x',
  '99x',
  'dd',
  '2dd',
  '9dd',
  'dw',
  'dW',
  'db',
  'dB',
  'de',
  'dE',
  'dge',
  'dgE',
  'd2w',
  '2dw',
  'd3b',
  'd$',
  'd0',
  'd^',
  'dh',
  'dl',
  'd3l',
  'dj',
  'dk',
  'd2j',
  'df,',
  'dF,',
  'dt,',
  'dT,',
  'd2f,',
  'dfz',
];

const editSequences = [
  ['x', 'u'],
  ['x', 'u', '<C-r>'],
  ['x', 'x', 'u'],
  ['x', 'x', 'u', 'u', '<C-r>'],
  ['dd', 'u'],
  ['dd', 'u', '<C-r>'],
  ['dw', 'u'],
  ['dw', 'u', '<C-r>'],
  ['d$', 'u'],
  ['dj', 'u'],
  ['u'],
  ['<C-r>'],
  ['x', '.'],
  ['dd', '.'],
  ['dw', '.'],
  ['dw', '.', '.'],
  ['x', 'dt,', '.'],
  ['d$', '.'],
  ['3x', '.'],
  ['f,', 'x'],
  ['f,', 'dl'],
  ['f,', 'd;'],
  ['f,', 'd,'],
  ['t,', 'd;'],
  ['$', 'dd'],
];

export const editCases: FixtureCase[] = Object.entries(editBuffers).flatMap(
  ([buffer, lines]) =>
    lines.flatMap((line, row) =>
      positions(line.length).flatMap((col) =>
        [...editCommands.map((command) => [command]), ...editSequences].map(
          (commands) => ({
            buffer,
            at: [row, col] as [number, number],
            commands,
          }),
        ),
      ),
    ),
);
