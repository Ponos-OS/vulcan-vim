import type { Key } from '../types.ts';
import { err, ok, type Result } from '../result.ts';

const NAMED_KEYS: Readonly<Record<string, Key>> = { Esc: 'Esc', lt: '<' };
const CONTROL_KEY = /^C-(.)$/;

export function parseKeys(notation: string): Result<Key[]> {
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
      return err(new Error(`Unclosed "<" at ${index} in "${notation}"`));
    }
    const special = parseSpecialKey(notation.slice(index + 1, end));
    if (!special.ok) {
      return special;
    }
    keys.push(special.value);
    index = end + 1;
  }
  return ok(keys);
}

function parseSpecialKey(name: string): Result<Key> {
  const named = NAMED_KEYS[name];
  if (named) {
    return ok(named);
  }
  const control = CONTROL_KEY.exec(name);
  if (control) {
    return ok(`Ctrl-${(control[1] as string).toLowerCase()}`);
  }
  return err(new Error(`Unknown key <${name}>`));
}
