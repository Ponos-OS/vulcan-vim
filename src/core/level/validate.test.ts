import { describe, expect, it } from 'vitest';

import type { LevelData } from './types.ts';
import { validateLevel } from './validate.ts';

const valid: LevelData = {
  id: '1.1',
  name: 'Test',
  type: 'intro',
  introduces: ['l'],
  text: ['....', '....'],
  markers: ['S   ', '@  *'],
  legend: { S: { name: 'Scribe', lines: ['Hi'] } },
  goal: { kind: 'reach' },
  par: 'lll',
};

function problemsWith(change: Partial<LevelData>): string[] {
  return validateLevel({ ...valid, ...change });
}

describe('validateLevel', () => {
  it('accepts a valid level', () => {
    expect(validateLevel(valid)).toEqual([]);
  });

  it('prefixes every problem with the level id', () => {
    expect(problemsWith({ markers: ['S   ', '   *'] })[0]).toMatch(/^1\.1: /);
  });

  it('rejects text and markers of different shapes', () => {
    expect(problemsWith({ markers: ['S   '] })).toContain(
      '1.1: text and markers have different row counts',
    );
    expect(problemsWith({ markers: ['S   ', '@ *'] })).toContain(
      '1.1: row 1 of text and markers differ in length',
    );
  });

  it('needs exactly one start', () => {
    expect(problemsWith({ markers: ['S@  ', '@  *'] })).toContain(
      '1.1: needs exactly one "@", found 2',
    );
  });

  it('rejects unknown markers', () => {
    expect(problemsWith({ markers: ['S   ', '@ ?*'] })).toContain(
      '1.1: unknown marker "?"',
    );
  });

  it('matches NPC letters with the legend in both directions', () => {
    expect(problemsWith({ legend: undefined })).toContain(
      '1.1: NPC "S" has no legend',
    );
    expect(
      problemsWith({
        legend: { ...valid.legend, Q: { name: 'Quiet', lines: ['...'] } },
      }),
    ).toContain('1.1: legend "Q" is not on the map');
  });

  it('rejects an unknown goal kind', () => {
    expect(problemsWith({ goal: { kind: 'dance' } })).toContain(
      '1.1: unknown goal kind "dance"',
    );
  });

  it('applies the goal rule validation', () => {
    expect(problemsWith({ markers: ['S   ', '@   '] })).toContain(
      '1.1: reach needs a "*" marker',
    );
    expect(problemsWith({ goal: { kind: 'collect' } })).toContain(
      '1.1: collect needs at least one "o" marker',
    );
  });

  it('rejects an unparsable or empty par', () => {
    expect(problemsWith({ par: '<Nope>' })[0]).toContain('par is invalid');
    expect(problemsWith({ par: '' })).toContain('1.1: par is empty');
  });

  it('rejects a malformed id', () => {
    expect(problemsWith({ id: 'one' })).toContain(
      '1.1: id must look like "world.level"'.replace('1.1', 'one'),
    );
  });
});

describe('validateLevel with rooms', () => {
  const room = { text: ['...'], markers: ['@ *'] };

  it('accepts a level with valid extra rooms', () => {
    expect(problemsWith({ rooms: [room] })).toEqual([]);
  });

  it('names the room that has the problem', () => {
    const broken = { text: ['...'], markers: ['  *'] };

    expect(problemsWith({ rooms: [broken] })).toContain(
      '1.1: room 2: needs exactly one "@", found 0',
    );
  });

  it('checks the goal rule in every room', () => {
    const noGoal = { text: ['...'], markers: ['@  '] };

    expect(problemsWith({ rooms: [noGoal] })).toContain(
      '1.1: room 2: reach needs a "*" marker',
    );
  });

  it('takes NPC letters from every room', () => {
    const withNpc = { text: ['...'], markers: ['@S*'] };

    expect(problemsWith({ rooms: [withNpc] })).toEqual([]);
    expect(problemsWith({ rooms: [withNpc], legend: undefined })).toContain(
      '1.1: NPC "S" has no legend',
    );
  });
});
