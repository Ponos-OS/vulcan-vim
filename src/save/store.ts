import { attempt, err, type Result } from '../core/result.ts';
import { newSave, parseSave, type SaveData } from './save.ts';

export const STORAGE_KEY = 'vulcan-vim:save';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface SaveStore {
  exists(): boolean;
  load(): SaveData;
  write(save: SaveData): Result<void>;
}

export function createSaveStore(storage: StorageLike | undefined): SaveStore {
  return {
    exists() {
      const raw = attempt(() => storage?.getItem(STORAGE_KEY) ?? null);
      return raw.ok && raw.value !== null;
    },
    load() {
      const raw = attempt(() => storage?.getItem(STORAGE_KEY) ?? null);
      if (!raw.ok) {
        return newSave();
      }
      const parsed = parseSave(raw.value);
      return parsed.ok ? parsed.value : newSave();
    },
    write(save) {
      if (!storage) {
        return err(new Error('Storage is unavailable'));
      }
      return attempt(() => storage.setItem(STORAGE_KEY, JSON.stringify(save)));
    },
  };
}
