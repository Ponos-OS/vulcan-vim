import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { parseKeys } from '../src/core/level/keys.ts';
import { play, startLevel } from '../src/core/level/play.ts';
import type { WorldFile } from '../src/core/level/types.ts';
import { allowedKeys } from '../src/core/level/unlocks.ts';
import { validateLevel } from '../src/core/level/validate.ts';
import { WORLDS } from '../src/levels/worlds.ts';

function readWorld(number: number): WorldFile {
  const url = new URL(`../public/levels/world-${number}.json`, import.meta.url);
  return JSON.parse(readFileSync(url, 'utf8'));
}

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
    } else {
      commands.push(key);
    }
  }
  return commands;
}

const joined = WORLDS.flatMap((world) => readWorld(world.number).levels);

describe.each(WORLDS)('world $number ($name)', (world) => {
  const file = readWorld(world.number);
  const levels = file.levels;

  it('is made of the first levels of the world table, in order', () => {
    expect(levels.map((level) => level.id)).toEqual(
      world.levels.slice(0, levels.length).map((entry) => entry.id),
    );
    expect(file.world).toBe(world.number);
  });

  it.each(levels.map((level) => [level.id, level] as const))(
    'level %s is valid and its par solution completes it in exactly par keystrokes',
    (_id, level) => {
      expect(validateLevel(level)).toEqual([]);

      const keys = parseKeys(level.par);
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
