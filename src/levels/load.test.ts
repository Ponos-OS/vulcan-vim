import { describe, expect, it } from 'vitest';

import type { WorldFile } from '../core/level/types.ts';
import { loadWorld } from './load.ts';

const level = {
  id: '1.1',
  introduces: ['l'],
  text: ['...'],
  markers: ['@ *'],
  goal: { kind: 'reach' },
  par: 'll',
};

describe('loadWorld', () => {
  it('requests the world file relative to the site', async () => {
    const urls: string[] = [];
    const file: WorldFile = { world: 1, levels: [level] };

    const loaded = await loadWorld(1, async (url) => (urls.push(url), file));

    expect(urls).toEqual(['./levels/world-1.json']);
    expect(loaded).toBe(file);
  });

  it('rejects a world with an invalid level', async () => {
    const broken = { world: 1, levels: [{ ...level, markers: ['  *'] }] };

    await expect(loadWorld(1, async () => broken)).rejects.toThrow(
      'needs exactly one "@"',
    );
  });
});
