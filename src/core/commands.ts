import type { Key } from './types.ts';
import {
  firstNonBlank,
  left,
  lineEnd,
  lineStart,
  right,
} from './motions/horizontal.ts';
import type { Motion } from './motions/types.ts';
import { down, up } from './motions/vertical.ts';
import {
  bigWordEnd,
  nextBigWord,
  nextWord,
  previousBigWord,
  previousBigWordEnd,
  previousWord,
  previousWordEnd,
  wordEnd,
} from './motions/word.ts';

export const MOTIONS: Readonly<Record<string, Motion>> = {
  h: left,
  l: right,
  j: down,
  k: up,
  '0': lineStart,
  '^': firstNonBlank,
  $: lineEnd,
  w: nextWord,
  W: nextBigWord,
  b: previousWord,
  B: previousBigWord,
  e: wordEnd,
  E: bigWordEnd,
  ge: previousWordEnd,
  gE: previousBigWordEnd,
};

export const FIND_COMMANDS = ['f', 'F', 't', 'T'] as const;
export const REPEAT_FIND_COMMANDS = [';', ','] as const;
export const COUNT_DIGITS = [
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
] as const;

export const INCLUSIVE_MOTIONS: ReadonlySet<Key> = new Set([
  'e',
  'E',
  'ge',
  'gE',
  '$',
]);

export const EDIT_COMMANDS = ['x', 'd', 'dd', 'u', 'Ctrl-r', '.'] as const;

export const SUPPORTED_COMMANDS: ReadonlySet<Key> = new Set([
  ...Object.keys(MOTIONS),
  ...FIND_COMMANDS,
  ...REPEAT_FIND_COMMANDS,
  ...COUNT_DIGITS,
  ...EDIT_COMMANDS,
]);
