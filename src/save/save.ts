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

export function parseSave(raw: string | null): SaveData | undefined {
  if (raw === null) {
    return undefined;
  }
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return undefined;
  }
  if (!isRecord(value) || value.version !== SAVE_VERSION) {
    return undefined;
  }
  const { name, current, levels } = value;
  if (typeof name !== 'string' || typeof current !== 'string') {
    return undefined;
  }
  if (!isRecord(levels)) {
    return undefined;
  }

  const cleaned: Record<string, LevelRecord> = {};
  for (const [id, record] of Object.entries(levels)) {
    if (!isLevelRecord(record)) {
      return undefined;
    }
    cleaned[id] = {
      stars: record.stars,
      best: record.best,
      ...(record.time === undefined ? {} : { time: record.time }),
    };
  }
  return {
    version: SAVE_VERSION,
    name: sanitizeName(name),
    current,
    levels: cleaned,
  };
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
