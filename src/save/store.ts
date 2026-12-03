import { newSave, parseSave, type SaveData } from './save.ts';

export const STORAGE_KEY = 'vulcan-vim:save';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface SaveStore {
  load(): SaveData;
  write(save: SaveData): boolean;
}

export function createSaveStore(storage: StorageLike | undefined): SaveStore {
  return {
    load() {
      try {
        return parseSave(storage?.getItem(STORAGE_KEY) ?? null) ?? newSave();
      } catch {
        return newSave();
      }
    },
    write(save) {
      if (!storage) {
        return false;
      }
      try {
        storage.setItem(STORAGE_KEY, JSON.stringify(save));
        return true;
      } catch {
        return false;
      }
    },
  };
}
