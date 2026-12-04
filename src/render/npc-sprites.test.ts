import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { NPC_SPRITE_COUNT, spriteIndexFor } from './npc-sprites.ts';

const SPRITE_DIR = new URL('../assets/npcs/', import.meta.url);
const files = readdirSync(SPRITE_DIR).filter((file) => file.endsWith('.svg'));

describe('npc sprites', () => {
  it('ships ten sprites', () => {
    expect(NPC_SPRITE_COUNT).toBe(10);
  });

  it('gives the same NPC the same sprite every time', () => {
    expect(spriteIndexFor('Lantern Keeper')).toBe(
      spriteIndexFor('Lantern Keeper'),
    );
  });

  it('always picks an existing sprite', () => {
    for (const name of ['', 'S', 'Glitch Warden', 'Bridge Keeper', '🤖']) {
      const index = spriteIndexFor(name);
      expect(index).toBeGreaterThanOrEqual(0);
      expect(index).toBeLessThan(NPC_SPRITE_COUNT);
    }
  });

  it('spreads different names across several sprites', () => {
    const names = ['Lantern Keeper', 'Path Keeper', 'Glitch Warden', 'Echo'];
    const used = new Set(names.map(spriteIndexFor));
    expect(used.size).toBeGreaterThan(1);
  });

  it.each(files)('%s stays small and sizes itself', (file) => {
    const svg = readFileSync(new URL(file, SPRITE_DIR), 'utf8');
    expect(svg.length).toBeLessThan(1500);
    expect(
      svg.match(/<(rect|circle|polygon|polyline|path)\b/g)?.length,
    ).toBeLessThanOrEqual(14);
    expect(svg).toContain('viewBox="0 0 12 16"');
    expect(svg).toContain('width="12"');
  });

  it('gives every sprite its own colour scheme', () => {
    const schemes = files.map((file) => {
      const svg = readFileSync(new URL(file, SPRITE_DIR), 'utf8');
      return [...new Set(svg.match(/#[0-9a-f]{6}/gi))].sort().join();
    });
    expect(new Set(schemes).size).toBe(files.length);
  });
});
