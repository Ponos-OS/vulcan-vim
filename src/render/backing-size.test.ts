import { describe, expect, it } from 'vitest';

import { backingSize } from './backing-size.ts';

describe('backingSize', () => {
  it('scales by the device pixel ratio', () => {
    expect(backingSize(100, 1.5)).toBe(150);
  });

  it('caps the ratio at 2', () => {
    expect(backingSize(100, 3)).toBe(200);
  });
});
