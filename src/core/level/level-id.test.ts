import { describe, expect, it } from 'vitest';

import { formatLevelId, parseLevelId } from './level-id.ts';

describe('level ids', () => {
  it('round-trips world.level', () => {
    expect(formatLevelId({ world: 2, level: 4 })).toBe('2.4');
    expect(parseLevelId('2.4')).toEqual({ world: 2, level: 4 });
  });

  it('rejects malformed ids', () => {
    expect(parseLevelId('2')).toBeUndefined();
    expect(parseLevelId('a.b')).toBeUndefined();
  });
});
