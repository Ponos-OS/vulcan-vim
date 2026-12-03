import type { Key } from '../core/types.ts';

export interface KeyEventLike {
  readonly key: string;
  readonly ctrlKey: boolean;
  readonly altKey: boolean;
  readonly metaKey: boolean;
  readonly isComposing?: boolean;
}

const LETTER = /^[a-z]$/i;

export function toKey(event: KeyEventLike): Key | undefined {
  if (event.isComposing || event.altKey || event.metaKey) return undefined;
  if (event.key === 'Escape') return 'Esc';
  if (event.key.length !== 1) return undefined;
  if (!event.ctrlKey) return event.key;
  return LETTER.test(event.key) ? `Ctrl-${event.key.toLowerCase()}` : undefined;
}

export function shouldPreventDefault(
  event: KeyEventLike,
  key: Key,
  allows: (key: Key) => boolean,
): boolean {
  return event.ctrlKey ? allows(key) : true;
}
