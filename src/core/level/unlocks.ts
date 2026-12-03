import type { Key } from '../types.ts';
import type { LevelData } from './types.ts';

export function allowedKeys(
  orderedLevels: readonly LevelData[],
  index: number,
): ReadonlySet<Key> {
  const unlocked = new Set(
    orderedLevels.slice(0, index + 1).flatMap((level) => level.introduces),
  );
  for (const key of orderedLevels[index]?.lock ?? []) {
    unlocked.delete(key);
  }
  return unlocked;
}
