import { describe, expect, it } from 'vitest';

import { err, ok, type Result } from '../core/result.ts';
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
  const fetcher = async (url: string) => (urls.push(url), ok(files[url]));
  return { urls, fetcher };
}

async function expectFailure(
  result: Promise<Result<unknown>>,
  message: string | RegExp,
): Promise<void> {
  const settled = await result;

  expect(settled.ok).toBe(false);
  expect(settled.ok ? '' : settled.error.message).toMatch(message);
}

describe('loadWorlds', () => {
  it('loads world-1, world-2, ... relative to the site until one is missing', async () => {
    const { urls, fetcher } = serve({
      './levels/world-1.json': world(1),
      './levels/world-2.json': world(2),
    });

    const result = await loadWorlds(fetcher);

    expect(urls).toEqual([
      './levels/world-1.json',
      './levels/world-2.json',
      './levels/world-3.json',
    ]);
    expect(result.ok && result.value.map((file) => file.worldNumber)).toEqual([
      1, 2,
    ]);
  });

  it('gives every level the backdrop of its world', async () => {
    const { fetcher } = serve({
      './levels/world-1.json': world(1, { backdrop: 'venus' }),
    });

    const result = await loadWorlds(fetcher);

    expect(result.ok && result.value[0]?.levels[0]?.backdrop).toBe('venus');
  });

  it('fails when there are no worlds at all', async () => {
    expect(await loadWorlds(serve({}).fetcher)).toEqual(
      err(new Error('No levels found')),
    );
  });

  it('returns the error of a fetch that fails', async () => {
    const failure = new Error('offline');

    expect(await loadWorlds(async () => err(failure))).toEqual(err(failure));
  });

  it('rejects a world with an invalid level', async () => {
    const broken = world(1, { levels: [{ ...level, markers: ['  *'] }] });
    const { fetcher } = serve({ './levels/world-1.json': broken });

    await expectFailure(loadWorlds(fetcher), 'needs exactly one "@"');
  });

  it('rejects a file whose worldNumber does not match its name', async () => {
    const { fetcher } = serve({ './levels/world-1.json': world(2) });

    await expectFailure(loadWorlds(fetcher), 'worldNumber is 2, expected 1');
  });

  it('rejects an unknown backdrop and a missing world name', async () => {
    const { fetcher } = serve({
      './levels/world-1.json': world(1, { backdrop: 'pluto', name: ' ' }),
    });

    await expectFailure(
      loadWorlds(fetcher),
      /needs a name[\s\S]*unknown backdrop "pluto"/,
    );
  });

  it('rejects a level that belongs to another world', async () => {
    const stray = world(1, { levels: [{ ...level, id: '2.1' }] });
    const { fetcher } = serve({ './levels/world-1.json': stray });

    await expectFailure(
      loadWorlds(fetcher),
      'level 2.1 does not belong to world 1',
    );
  });
});
