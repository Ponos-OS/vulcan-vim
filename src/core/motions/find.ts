import type { FindKind, FindSearch } from '../types.ts';

export function reverseKind(kind: FindKind): FindKind {
  const reversed = { f: 'F', F: 'f', t: 'T', T: 't' } as const;
  return reversed[kind];
}

export function findInLine(
  line: string,
  from: number,
  { kind, char }: FindSearch,
  count: number,
  isRepeat: boolean,
): number | undefined {
  const direction = kind === 'f' || kind === 't' ? 1 : -1;
  const isTill = kind === 't' || kind === 'T';
  let stop = !(isRepeat && isTill && count === 1);
  let col = from;
  for (let remaining = count; remaining > 0; remaining--) {
    for (;;) {
      col += direction;
      if (col < 0 || col >= line.length) {
        return undefined;
      }
      if (line[col] === char && stop) {
        break;
      }
      stop = true;
    }
  }
  return isTill ? col - direction : col;
}
