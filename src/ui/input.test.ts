import { describe, expect, it } from 'vitest';

import {
  routeKey,
  shouldPreventDefault,
  toKey,
  type KeyEventLike,
} from './input.ts';

function event(key: string, extra: Partial<KeyEventLike> = {}): KeyEventLike {
  return {
    key,
    ctrlKey: false,
    altKey: false,
    metaKey: false,
    ...extra,
  };
}

describe('toKey', () => {
  it('passes plain and shifted characters through', () => {
    expect(toKey(event('l'))).toBe('l');
    expect(toKey(event('W'))).toBe('W');
    expect(toKey(event('$'))).toBe('$');
    expect(toKey(event(' '))).toBe(' ');
  });

  it('names Escape and control combinations', () => {
    expect(toKey(event('Escape'))).toBe('Esc');
    expect(toKey(event('d', { ctrlKey: true }))).toBe('Ctrl-d');
    expect(toKey(event('D', { ctrlKey: true }))).toBe('Ctrl-d');
  });

  it('ignores bare modifiers, navigation keys and unsupported control keys', () => {
    expect(toKey(event('Shift'))).toBeUndefined();
    expect(toKey(event('ArrowUp'))).toBeUndefined();
    expect(toKey(event('Enter'))).toBeUndefined();
    expect(toKey(event('1', { ctrlKey: true }))).toBeUndefined();
  });

  it('leaves browser shortcuts and composition alone', () => {
    expect(toKey(event('l', { metaKey: true }))).toBeUndefined();
    expect(toKey(event('l', { altKey: true }))).toBeUndefined();
    expect(toKey(event('l', { isComposing: true }))).toBeUndefined();
  });
});

describe('shouldPreventDefault', () => {
  it('always prevents plain keys, so space does not scroll', () => {
    expect(shouldPreventDefault(event(' '), ' ', () => false)).toBe(true);
  });

  it('prevents control combinations only when the level allows them', () => {
    const ctrlD = event('d', { ctrlKey: true });

    expect(shouldPreventDefault(ctrlD, 'Ctrl-d', () => true)).toBe(true);
    expect(shouldPreventDefault(ctrlD, 'Ctrl-d', () => false)).toBe(false);
  });
});

describe('routeKey', () => {
  it('sends ordinary keys to the game while the menu is closed', () => {
    expect(routeKey(event('l'), false)).toBe('game');
    expect(routeKey(event('Escape'), false)).toBe('game');
  });

  it('toggles the menu on Tab either way', () => {
    expect(routeKey(event('Tab'), false)).toBe('toggle-menu');
    expect(routeKey(event('Tab'), true)).toBe('toggle-menu');
  });

  it('leaves browser Tab shortcuts alone', () => {
    expect(routeKey(event('Tab', { ctrlKey: true }), false)).toBe('game');
    expect(routeKey(event('Tab', { altKey: true }), true)).toBe('menu');
  });

  it('closes the menu on Escape and keeps other keys away from the game', () => {
    expect(routeKey(event('Escape'), true)).toBe('close-menu');
    expect(routeKey(event('l'), true)).toBe('menu');
  });
});
