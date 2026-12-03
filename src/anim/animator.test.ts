import { describe, expect, it } from 'vitest';

import { BUMP_MS, createAnimator, GLIDE_MS, POP_MS } from './animator.ts';

const motion = { reducedMotion: false };

describe('cursor glide', () => {
  it('interpolates towards the target and settles on it', () => {
    const animator = createAnimator(motion);
    animator.reset({ x: 0, y: 0 });

    animator.moveTo({ x: 4, y: 0 }, 0);
    expect(animator.update(GLIDE_MS / 2)).toBe(true);
    expect(animator.cursor.x).toBeGreaterThan(0);
    expect(animator.cursor.x).toBeLessThan(4);

    expect(animator.update(GLIDE_MS)).toBe(false);
    expect(animator.cursor.x).toBe(4);
  });

  it('retargets from the current position instead of queueing', () => {
    const animator = createAnimator(motion);
    animator.reset({ x: 0, y: 0 });
    animator.moveTo({ x: 4, y: 0 }, 0);
    animator.update(GLIDE_MS / 2);
    const midway = animator.cursor.x;

    animator.moveTo({ x: 5, y: 0 }, GLIDE_MS / 2);
    animator.update(GLIDE_MS / 2);
    expect(animator.cursor.x).toBeCloseTo(midway, 5);

    animator.update(GLIDE_MS * 2);
    expect(animator.cursor.x).toBe(5);
  });

  it('never revives a superseded glide', () => {
    const animator = createAnimator(motion);
    animator.reset({ x: 0, y: 0 });
    animator.moveTo({ x: 10, y: 0 }, 0);
    animator.update(10);
    animator.moveTo({ x: 11, y: 0 }, 20);
    animator.update(25);
    animator.update(GLIDE_MS + 22);

    animator.update(GLIDE_MS * 3);

    expect(animator.cursor.x).toBe(11);
  });

  it('is instant under reduced motion', () => {
    const animator = createAnimator({ reducedMotion: true });

    animator.moveTo({ x: 3, y: 2 }, 0);

    expect(animator.cursor).toEqual({ x: 3, y: 2 });
    expect(animator.update(0)).toBe(false);
  });

  it('jumps without animating on reset', () => {
    const animator = createAnimator(motion);
    animator.moveTo({ x: 9, y: 9 }, 0);

    animator.reset({ x: 1, y: 1 });

    expect(animator.cursor).toEqual({ x: 1, y: 1 });
    expect(animator.update(1000)).toBe(false);
  });
});

describe('bump', () => {
  it('nudges in the given direction and returns to zero', () => {
    const animator = createAnimator(motion);

    animator.bump({ x: 1, y: 0 }, 0);
    animator.update(BUMP_MS / 2);
    expect(animator.bumpOffset.x).toBeGreaterThan(0);
    expect(animator.bumpOffset.y).toBe(0);

    expect(animator.update(BUMP_MS)).toBe(false);
    expect(animator.bumpOffset.x).toBeCloseTo(0, 5);
  });

  it('does nothing under reduced motion', () => {
    const animator = createAnimator({ reducedMotion: true });

    animator.bump({ x: 1, y: 0 }, 0);

    expect(animator.update(10)).toBe(false);
    expect(animator.bumpOffset).toEqual({ x: 0, y: 0 });
  });
});

describe('pop', () => {
  it('lives for its duration and then disappears', () => {
    const animator = createAnimator(motion);

    animator.pop({ x: 2, y: 1 }, 0);
    animator.update(POP_MS / 2);
    expect(animator.pops).toHaveLength(1);
    expect(animator.pops[0]).toMatchObject({ col: 2, row: 1 });

    animator.update(POP_MS);
    expect(animator.pops).toHaveLength(0);
  });
});
