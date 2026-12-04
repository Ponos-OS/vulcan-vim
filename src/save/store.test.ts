import { describe, expect, it } from 'vitest';

import { newSave, rename } from './save.ts';
import { createSaveStore, STORAGE_KEY, type StorageLike } from './store.ts';

function memory(initial: Record<string, string> = {}): StorageLike & {
  data: Record<string, string>;
} {
  const data = { ...initial };
  return {
    data,
    getItem: (key) => data[key] ?? null,
    setItem: (key, value) => {
      data[key] = value;
    },
  };
}

describe('save store', () => {
  it('loads a fresh save when nothing is stored', () => {
    expect(createSaveStore(memory()).load()).toEqual(newSave());
  });

  it('knows whether a save was ever written', () => {
    const storage = memory();
    const store = createSaveStore(storage);

    expect(store.exists()).toBe(false);
    store.write(newSave());
    expect(store.exists()).toBe(true);
    expect(createSaveStore(undefined).exists()).toBe(false);
  });

  it('writes and loads again', () => {
    const storage = memory();
    const store = createSaveStore(storage);
    const save = rename(newSave(), 'Ada');

    expect(store.write(save).ok).toBe(true);

    expect(storage.data[STORAGE_KEY]).toBeDefined();
    expect(createSaveStore(storage).load()).toEqual(save);
  });

  it('falls back to a fresh save on corrupt data', () => {
    const store = createSaveStore(memory({ [STORAGE_KEY]: '{oops' }));

    expect(store.load()).toEqual(newSave());
  });

  it('survives storage that throws', () => {
    const broken: StorageLike = {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => {
        throw new Error('quota');
      },
    };
    const store = createSaveStore(broken);

    expect(store.load()).toEqual(newSave());
    expect(store.write(newSave()).ok).toBe(false);
  });

  it('reports a failed write when storage is unavailable', () => {
    const store = createSaveStore(undefined);

    expect(store.load()).toEqual(newSave());
    expect(store.write(newSave()).ok).toBe(false);
  });
});
