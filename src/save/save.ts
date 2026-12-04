import { parseLevelId } from '../core/level/level-id.ts';
import { attempt, err, ok, type Result } from '../core/result.ts';

export const DEFAULT_NAME = 'hjkl Enjoyer';
export const MAX_NAME_LENGTH = 24;
export const SAVE_VERSION = 1;
export const FIRST_LEVEL = '1.1';

export interface LevelRecord {
  readonly stars: 1 | 2 | 3;
  readonly best: number;
  readonly time?: number;
}

export interface SaveData {
  readonly version: typeof SAVE_VERSION;
  readonly name: string;
  readonly current: string;
  readonly levels: Readonly<Record<string, LevelRecord>>;
}

export function newSave(): SaveData {
  return {
    version: SAVE_VERSION,
    name: DEFAULT_NAME,
    current: FIRST_LEVEL,
    levels: {},
  };
}

export function sanitizeName(name: string): string {
  const trimmed = name.trim().slice(0, MAX_NAME_LENGTH).trim();
  return trimmed === '' ? DEFAULT_NAME : trimmed;
}

export function rename(save: SaveData, name: string): SaveData {
  return { ...save, name: sanitizeName(name) };
}

export function setCurrent(save: SaveData, levelId: string): SaveData {
  return { ...save, current: levelId };
}

export function recordClear(
  save: SaveData,
  levelId: string,
  keystrokes: number,
  stars: 1 | 2 | 3,
  timeMs?: number,
): SaveData {
  const previous = save.levels[levelId];
  const time = fastest(previous?.time, timeMs);
  const record: LevelRecord = {
    stars: previous ? (Math.max(previous.stars, stars) as 1 | 2 | 3) : stars,
    best: previous ? Math.min(previous.best, keystrokes) : keystrokes,
    ...(time === undefined ? {} : { time }),
  };
  return { ...save, levels: { ...save.levels, [levelId]: record } };
}

function fastest(
  previous: number | undefined,
  current: number | undefined,
): number | undefined {
  if (previous === undefined) {
    return current;
  }
  if (current === undefined) {
    return previous;
  }
  return Math.min(previous, current);
}

export function isUnlocked(
  orderedIds: readonly string[],
  save: SaveData,
  levelId: string,
): boolean {
  const index = orderedIds.indexOf(levelId);
  if (index < 0) {
    return false;
  }
  if (index === 0) {
    return true;
  }
  return (orderedIds[index - 1] as string) in save.levels;
}

export function resumeLevel(
  orderedIds: readonly string[],
  save: SaveData,
  world: number,
): string | undefined {
  const inWorld = orderedIds.filter((id) => parseLevelId(id)?.world === world);
  if (
    inWorld.includes(save.current) &&
    isUnlocked(orderedIds, save, save.current)
  ) {
    return save.current;
  }
  const next = inWorld.find(
    (id) => !(id in save.levels) && isUnlocked(orderedIds, save, id),
  );
  return next ?? inWorld[0];
}

export function parseSave(raw: string | null): Result<SaveData> {
  if (raw === null) {
    return err(new Error('No save stored'));
  }
  const parsed = attempt(() => JSON.parse(raw) as unknown);
  if (!parsed.ok) {
    return err(new Error(`Save is not JSON: ${parsed.error.message}`));
  }
  const value = parsed.value;
  if (!isRecord(value) || value.version !== SAVE_VERSION) {
    return err(new Error('Save has an unknown format or version'));
  }
  const { name, current, levels } = value;
  if (typeof name !== 'string' || typeof current !== 'string') {
    return err(new Error('Save has an invalid name or current level'));
  }
  if (!isRecord(levels)) {
    return err(new Error('Save has invalid levels'));
  }

  const cleaned: Record<string, LevelRecord> = {};
  for (const [id, record] of Object.entries(levels)) {
    if (!isLevelRecord(record)) {
      return err(new Error(`Save has an invalid record for level ${id}`));
    }
    cleaned[id] = {
      stars: record.stars,
      best: record.best,
      ...(record.time === undefined ? {} : { time: record.time }),
    };
  }
  return ok({
    version: SAVE_VERSION,
    name: sanitizeName(name),
    current,
    levels: cleaned,
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isLevelRecord(value: unknown): value is LevelRecord {
  if (!isRecord(value)) {
    return false;
  }
  const { stars, best, time } = value;
  return (
    (stars === 1 || stars === 2 || stars === 3) &&
    isPositiveInteger(best) &&
    (time === undefined || isPositiveInteger(time))
  );
}

function isPositiveInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0;
}
