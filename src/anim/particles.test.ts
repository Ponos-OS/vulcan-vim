import { describe, expect, it } from 'vitest';

import { createParticlePool } from './particles.ts';

const spec = { x: 0.5, y: 1, vx: 0, vy: -0.001, life: 1000, size: 2 };

describe('particle pool', () => {
  it('reuses slots instead of allocating', () => {
    const pool = createParticlePool(2);
    const slots = [...pool.particles];

    pool.spawn(spec);
    pool.update(2000);
    pool.spawn(spec);

    expect(pool.particles).toEqual(slots);
    expect(pool.particles.every((p, i) => p === slots[i])).toBe(true);
  });

  it('refuses to spawn when full', () => {
    const pool = createParticlePool(1);

    expect(pool.spawn(spec)).toBe(true);
    expect(pool.spawn(spec)).toBe(false);
  });

  it('moves particles and expires them', () => {
    const pool = createParticlePool(1);
    pool.spawn(spec);

    pool.update(500);
    expect(pool.particles[0]?.y).toBeCloseTo(0.5);
    expect(pool.activeCount()).toBe(1);

    pool.update(500);
    expect(pool.activeCount()).toBe(0);
  });

  it('clears everything', () => {
    const pool = createParticlePool(3);
    pool.spawn(spec);
    pool.spawn(spec);

    pool.clear();

    expect(pool.activeCount()).toBe(0);
  });
});
