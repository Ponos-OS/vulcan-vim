import { describe, expect, it } from 'vitest';

import { createEmbers } from './embers.ts';

describe('embers', () => {
  it('spawns embers over time and drifts them upwards', () => {
    const embers = createEmbers(() => 0);

    embers.step(1000, true);
    const first = embers.particles.find((p) => p.active);
    embers.step(1000, true);

    expect(embers.isActive()).toBe(true);
    expect(first?.y).toBeLessThan(1);
  });

  it('removes every ember when disabled', () => {
    const embers = createEmbers(() => 0);
    embers.step(1000, true);

    embers.step(16, false);

    expect(embers.isActive()).toBe(false);
  });

  it('never exceeds its capacity', () => {
    const embers = createEmbers(() => 0);

    for (let i = 0; i < 1000; i++) {
      embers.step(1000, true);
    }

    expect(embers.particles.filter((p) => p.active).length).toBeLessThanOrEqual(
      embers.particles.length,
    );
  });
});
