export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
}

export interface ParticlePool {
  readonly particles: readonly Particle[];
  spawn(init: Omit<Particle, 'active' | 'maxLife'> & { life: number }): boolean;
  update(dtMs: number): void;
  clear(): void;
  activeCount(): number;
}

export function createParticlePool(capacity: number): ParticlePool {
  const particles: Particle[] = Array.from({ length: capacity }, () => ({
    active: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    life: 0,
    maxLife: 0,
    size: 0,
  }));

  return {
    particles,
    spawn(init) {
      const slot = particles.find((particle) => !particle.active);
      if (!slot) {
        return false;
      }
      Object.assign(slot, init, { active: true, maxLife: init.life });
      return true;
    },
    update(dtMs) {
      for (const particle of particles) {
        if (!particle.active) {
          continue;
        }
        particle.life -= dtMs;
        if (particle.life <= 0) {
          particle.active = false;
          continue;
        }
        particle.x += particle.vx * dtMs;
        particle.y += particle.vy * dtMs;
      }
    },
    clear() {
      for (const particle of particles) {
        particle.active = false;
      }
    },
    activeCount() {
      return particles.filter((particle) => particle.active).length;
    },
  };
}
