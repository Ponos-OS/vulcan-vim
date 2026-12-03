import { createParticlePool, type Particle } from './particles.ts';

const CAPACITY = 24;
const SPAWN_PER_SECOND = 6;

export interface Embers {
  readonly particles: readonly Particle[];
  step(dtMs: number, enabled: boolean): void;
  isActive(): boolean;
}

export function createEmbers(random: () => number = Math.random): Embers {
  const pool = createParticlePool(CAPACITY);

  return {
    particles: pool.particles,
    step(dtMs, enabled) {
      if (!enabled) {
        pool.clear();
        return;
      }
      pool.update(dtMs);
      if (random() < (SPAWN_PER_SECOND * dtMs) / 1000) {
        pool.spawn({
          x: random(),
          y: 1,
          vx: (random() - 0.5) * 0.00004,
          vy: -(0.00005 + random() * 0.00006),
          life: 6000 + random() * 6000,
          size: 1 + Math.floor(random() * 2),
        });
      }
    },
    isActive: () => pool.activeCount() > 0,
  };
}
