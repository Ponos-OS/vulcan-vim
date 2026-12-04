import { readdirSync, readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { parseKeys } from '../src/core/level/keys.ts';
import { play, startLevel } from '../src/core/level/play.ts';
import type { WorldFile } from '../src/core/level/types.ts';
import { allowedKeys } from '../src/core/level/unlocks.ts';
import { validateLevel } from '../src/core/level/validate.ts';
import { validateWorld } from '../src/levels/load.ts';

const levelsDir = new URL('../public/levels/', import.meta.url);

function readWorld(number: number): WorldFile {
  return JSON.parse(
    readFileSync(new URL(`world-${number}.json`, levelsDir), 'utf8'),
  );
}

const worldCount = readdirSync(levelsDir).filter((file) =>
  /^world-\d+\.json$/.test(file),
).length;
const worlds = Array.from({ length: worldCount }, (_, i) => readWorld(i + 1));

const FIND_COMMANDS = new Set(['f', 'F', 't', 'T']);

function commandsIn(keys: readonly string[]): string[] {
  const commands: string[] = [];
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i] as string;
    if (FIND_COMMANDS.has(key)) {
      commands.push(key);
      i++;
    } else if (key === 'g') {
      commands.push(`g${keys[++i]}`);
    } else if (key === 'd' && keys[i + 1] === 'd') {
      commands.push('dd');
      i++;
    } else {
      commands.push(key);
    }
  }
  return commands;
}

const joined = worlds.flatMap((world) => world.levels);

describe('the world files', () => {
  it('are numbered 1, 2, 3, ... with no gap', () => {
    expect(worldCount).toBeGreaterThan(0);
    expect(worlds.map((world) => world.worldNumber)).toEqual(
      worlds.map((_, i) => i + 1),
    );
  });
});

describe.each(worlds)('world $worldNumber ($name)', (file) => {
  const levels = file.levels;

  it('is valid, with its levels numbered in order', () => {
    expect(validateWorld(file, file.worldNumber)).toEqual([]);
    expect(levels.map((level) => level.id)).toEqual(
      levels.map((_, i) => `${file.worldNumber}.${i + 1}`),
    );
  });

  it.each(levels.map((level) => [level.id, level] as const))(
    'level %s is valid and its par solution completes it in exactly par keystrokes',
    (_id, level) => {
      expect(validateLevel(level)).toEqual([]);

      const parsed = parseKeys(level.par);
      if (!parsed.ok) {
        expect.unreachable(parsed.error.message);
      }
      const keys = parsed.value;
      const allowed = allowedKeys(
        joined,
        joined.findIndex((candidate) => candidate.id === level.id),
      );
      expect(commandsIn(keys).filter((cmd) => !allowed.has(cmd))).toEqual([]);
      if (level.introduces.length > 0) {
        const used = commandsIn(keys);
        expect(
          level.introduces.some((cmd) => used.includes(cmd)),
          'par never uses a key this level introduces',
        ).toBe(true);
      }

      let session = startLevel(level, allowed);
      const events: string[] = [];
      keys.forEach((key, position) => {
        expect(session.status, `finished early at key ${position}`).toBe(
          'playing',
        );
        const result = play(session, key);
        session = result.session;
        events.push(...result.events.map((event) => event.type));
      });

      expect(events).not.toContain('caught');
      expect(events.filter((type) => type === 'roomChanged')).toHaveLength(
        level.rooms?.length ?? 0,
      );

      expect(session.status).toBe('complete');
      expect(session.keystrokes).toBe(keys.length);
    },
  );
});
