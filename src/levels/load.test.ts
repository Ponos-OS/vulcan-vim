import { describe, expect, it } from 'vitest';

import type { LevelData, WorldFile } from '../core/level/types.ts';
import { loadWorlds } from './load.ts';

const level: LevelData = {
  id: '1.1',
  name: 'First Steps',
  type: 'intro',
  introduces: ['l'],
  text: ['...'],
  markers: ['@ *'],
  goal: { kind: 'reach' },
  par: 'll',
};

function world(number: number, extra: Partial<WorldFile> = {}): WorldFile {
  return {
    worldNumber: number,
    name: `World ${number}`,
    backdrop: 'sun',
    levels: [{ ...level, id: `${number}.1` }],
    ...extra,
  };
}

function serve(files: Record<string, unknown>) {
  const urls: string[] = [];
  const fetcher = async (url: string) => (urls.push(url), files[url]);
  return { urls, fetcher };
}

describe('loadWorlds', () => {
  it('loads world-1, world-2, ... relative to the site until one is missing', async () => {
    const { urls, fetcher } = serve({
      './levels/world-1.json': world(1),
      './levels/world-2.json': world(2),
    });

    const worlds = await loadWorlds(fetcher);

    expect(urls).toEqual([
      './levels/world-1.json',
      './levels/world-2.json',
      './levels/world-3.json',
    ]);
    expect(worlds.map((file) => file.worldNumber)).toEqual([1, 2]);
  });

  it('gives every level the backdrop of its world', async () => {
    const { fetcher } = serve({
      './levels/world-1.json': world(1, { backdrop: 'venus' }),
    });

    const [first] = await loadWorlds(fetcher);

    expect(first?.levels[0]?.backdrop).toBe('venus');
  });

  it('fails when there are no worlds at all', async () => {
    await expect(loadWorlds(serve({}).fetcher)).rejects.toThrow(
      'No levels found',
    );
  });

  it('rejects a world with an invalid level', async () => {
    const broken = world(1, { levels: [{ ...level, markers: ['  *'] }] });
    const { fetcher } = serve({ './levels/world-1.json': broken });

    await expect(loadWorlds(fetcher)).rejects.toThrow('needs exactly one "@"');
  });

  it('rejects a file whose worldNumber does not match its name', async () => {
    const { fetcher } = serve({ './levels/world-1.json': world(2) });

    await expect(loadWorlds(fetcher)).rejects.toThrow(
      'worldNumber is 2, expected 1',
    );
  });

  it('rejects an unknown backdrop and a missing world name', async () => {
    const { fetcher } = serve({
      './levels/world-1.json': world(1, { backdrop: 'pluto', name: ' ' }),
    });

    await expect(loadWorlds(fetcher)).rejects.toThrow(
      /needs a name[\s\S]*unknown backdrop "pluto"/,
    );
  });

  it('rejects a level that belongs to another world', async () => {
    const stray = world(1, { levels: [{ ...level, id: '2.1' }] });
    const { fetcher } = serve({ './levels/world-1.json': stray });

    await expect(loadWorlds(fetcher)).rejects.toThrow(
      'level 2.1 does not belong to world 1',
    );
  });
});
