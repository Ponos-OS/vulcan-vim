export interface Backdrop {
  readonly surface: string;
  readonly skyTop: string;
  readonly skyBottom: string;
  readonly glow: string;
  readonly embers: string;
}

const SUN: Backdrop = {
  surface: '#1f1610',
  skyTop: '#3a1d0b',
  skyBottom: '#0d1413',
  glow: '#f2994a',
  embers: '#f2994a',
};

const BACKDROPS: Readonly<Record<number, Backdrop>> = { 1: SUN };

export function backdropFor(world: number): Backdrop {
  return BACKDROPS[world] ?? SUN;
}
