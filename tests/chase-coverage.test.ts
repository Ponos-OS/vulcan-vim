import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { cellKey } from '../src/core/buffer.ts';
import { hazardsOf, startLevel, tick } from '../src/core/level/play.ts';
import type { WorldFile } from '../src/core/level/types.ts';

const url = new URL('../public/levels/world-1.json', import.meta.url);
const world: WorldFile = JSON.parse(readFileSync(url, 'utf8'));

describe('the glitches of 1.6', () => {
  const level = world.levels.find(({ id }) => id === '1.6');

  it('between them roam almost the whole maze', () => {
    if (!level) {
      throw new Error('1.6 is missing');
    }
    let session = startLevel(level, new Set(['h', 'j', 'k', 'l']));
    const open = level.markers.flatMap((line, row) =>
      [...line].flatMap((char, col) =>
        char === '#' ? [] : [cellKey(row, col)],
      ),
    );
    const visited = new Set(
      hazardsOf(session).map(({ row, col }) => cellKey(row, col)),
    );

    for (let i = 0; i < 3000; i++) {
      session = tick(session).session;
      for (const { row, col } of hazardsOf(session)) {
        visited.add(cellKey(row, col));
      }
    }

    expect(visited.size / open.length).toBeGreaterThan(0.95);
  });
});
