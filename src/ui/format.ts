import type { Key } from '../core/types.ts';

const KEY_LABELS: Readonly<Record<string, string>> = {
  ' ': 'Space',
  Esc: 'Esc',
};

export function keycapLabel(key: Key | undefined): string {
  if (key === undefined) return '';
  return KEY_LABELS[key] ?? key;
}

export function counterText(keystrokes: number, par: number): string {
  return `${keystrokes} / ${par}`;
}

export function starsText(stars: number): string {
  return '★'.repeat(stars) + '☆'.repeat(3 - stars);
}
