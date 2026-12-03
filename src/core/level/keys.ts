import type { Key } from '../types.ts';

const NAMED_KEYS: Readonly<Record<string, Key>> = { Esc: 'Esc', lt: '<' };
const CONTROL_KEY = /^C-(.)$/;

export function parseKeys(notation: string): Key[] {
  const keys: Key[] = [];
  let index = 0;
  while (index < notation.length) {
    const char = notation[index] as string;
    if (char !== '<') {
      keys.push(char);
      index++;
      continue;
    }
    const end = notation.indexOf('>', index);
    if (end === -1) {
      throw new Error(`Unclosed "<" at ${index} in "${notation}"`);
    }
    keys.push(parseSpecialKey(notation.slice(index + 1, end)));
    index = end + 1;
  }
  return keys;
}

function parseSpecialKey(name: string): Key {
  const named = NAMED_KEYS[name];
  if (named) {
    return named;
  }
  const control = CONTROL_KEY.exec(name);
  if (control) {
    return `Ctrl-${(control[1] as string).toLowerCase()}`;
  }
  throw new Error(`Unknown key <${name}>`);
}
