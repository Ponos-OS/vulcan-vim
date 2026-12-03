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

const MERCURY: Backdrop = {
  surface: '#1b1816',
  skyTop: '#2c2824',
  skyBottom: '#0d1413',
  glow: '#b9a99a',
  embers: '#cdbfae',
};

const VENUS: Backdrop = {
  surface: '#1f1b10',
  skyTop: '#4b3b12',
  skyBottom: '#0d1413',
  glow: '#e8c96a',
  embers: '#f0dc94',
};

const BACKDROPS: Readonly<Record<string, Backdrop>> = {
  sun: SUN,
  mercury: MERCURY,
  venus: VENUS,
};

export function isBackdropName(name: string): boolean {
  return name in BACKDROPS;
}

export function backdropFor(name: string | undefined): Backdrop {
  return (name === undefined ? undefined : BACKDROPS[name]) ?? SUN;
}
