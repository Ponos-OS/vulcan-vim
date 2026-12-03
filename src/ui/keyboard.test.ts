import { describe, expect, it } from 'vitest';

import { needsKeyboard } from './keyboard.ts';

describe('needsKeyboard', () => {
  it('asks for a keyboard on touch-only devices', () => {
    expect(needsKeyboard({ coarsePointer: true, hover: false })).toBe(true);
  });

  it('lets desktops through', () => {
    expect(needsKeyboard({ coarsePointer: false, hover: true })).toBe(false);
  });

  it('lets touch laptops through', () => {
    expect(needsKeyboard({ coarsePointer: true, hover: true })).toBe(false);
  });
});
