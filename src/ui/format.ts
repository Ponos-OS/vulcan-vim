import type { Key } from '../core/types.ts';

const KEY_LABELS: Readonly<Record<string, string>> = {
  ' ': 'Space',
  Esc: 'Esc',
};

export function keycapLabel(key: Key | undefined): string {
  if (key === undefined) {
    return '';
  }
  return KEY_LABELS[key] ?? key;
}

export function counterText(keystrokes: number, par: number): string {
  return `${keystrokes} / ${par}`;
}

export function starsText(stars: number): string {
  return '★'.repeat(stars) + '☆'.repeat(3 - stars);
}

export function formatTime(ms: number): string {
  const tenths = Math.floor(ms / 100);
  const minutes = Math.floor(tenths / 600);
  const seconds = Math.floor((tenths % 600) / 10);
  return `${minutes}:${String(seconds).padStart(2, '0')}.${tenths % 10}`;
}

export function progressText(
  progress: { done: number; total: number } | undefined,
  room: { number: number; total: number } | undefined,
): string {
  if (progress) {
    return `${progress.done} / ${progress.total} targets`;
  }
  if (room) {
    return `Room ${room.number} / ${room.total}`;
  }
  return '';
}
