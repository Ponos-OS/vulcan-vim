// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import { createMenu, nextFocusIndex, type MenuModel } from './menu.ts';

const model: MenuModel = {
  playerName: 'Ada',
  worlds: [
    {
      name: 'Sun',
      levels: [
        { id: '1.1', name: 'First', stars: 3, locked: false, current: false },
        { id: '1.2', name: 'Second', stars: 0, locked: false, current: true },
        { id: '1.3', name: 'Third', stars: 0, locked: true, current: false },
      ],
    },
    {
      name: 'Mercury',
      levels: [
        {
          id: '2.1',
          name: 'Fourth',
          stars: 3,
          time: 24500,
          locked: false,
          current: false,
        },
      ],
    },
  ],
};

function setup() {
  const handlers = {
    onSelect: vi.fn(),
    onRename: vi.fn(),
    onSave: vi.fn(),
    onClose: vi.fn(),
  };
  const menu = createMenu(handlers);
  document.body.replaceChildren(menu.element);
  return { menu, handlers };
}

describe('nextFocusIndex', () => {
  it('moves within bounds', () => {
    expect(nextFocusIndex(0, 3, 1)).toBe(1);
    expect(nextFocusIndex(2, 3, 1)).toBe(2);
    expect(nextFocusIndex(0, 3, -1)).toBe(0);
  });

  it('starts from the ends when nothing is focused', () => {
    expect(nextFocusIndex(-1, 3, 1)).toBe(0);
    expect(nextFocusIndex(-1, 3, -1)).toBe(2);
    expect(nextFocusIndex(-1, 0, 1)).toBe(-1);
  });
});

describe('menu', () => {
  it('is closed until opened', () => {
    const { menu } = setup();

    expect(menu.isOpen).toBe(false);
    menu.open(model);
    expect(menu.isOpen).toBe(true);
    menu.close();
    expect(menu.isOpen).toBe(false);
  });

  it('lists the levels with stars and locks the unreachable ones', () => {
    const { menu } = setup();

    menu.open(model);

    const buttons = [...menu.element.querySelectorAll('.menu-levels button')];
    expect(buttons.map((b) => b.textContent)).toEqual([
      '★★★ 1.1 First',
      '☆☆☆ 1.2 Second',
      '🔒 1.3 Third',
      '★★★ 2.1 Fourth  0:24.5',
    ]);
    expect((buttons[2] as HTMLButtonElement).disabled).toBe(true);
  });

  it('groups the levels under a heading per world', () => {
    const { menu } = setup();

    menu.open(model);

    expect(
      [...menu.element.querySelectorAll('h2')].map((h) => h.textContent),
    ).toEqual(['Sun', 'Mercury']);
    expect(menu.element.querySelectorAll('ul')).toHaveLength(2);
  });

  it('focuses the current level on open', () => {
    const { menu } = setup();

    menu.open(model);

    expect(document.activeElement?.textContent).toContain('1.2');
  });

  it('selects a level', () => {
    const { menu, handlers } = setup();
    menu.open(model);

    (
      menu.element.querySelectorAll('.menu-levels button')[0] as HTMLElement
    ).click();

    expect(handlers.onSelect).toHaveBeenCalledWith('1.1');
  });

  it('moves focus with the arrow keys through levels, name and save', () => {
    const { menu } = setup();
    menu.open(model);
    const press = (key: string) =>
      document.activeElement?.dispatchEvent(
        new KeyboardEvent('keydown', { key, bubbles: true }),
      );

    press('ArrowUp');
    expect(document.activeElement?.textContent).toContain('1.1');

    press('ArrowDown');
    press('ArrowDown');
    expect(document.activeElement?.textContent).toContain('2.1');

    press('ArrowDown');
    expect(document.activeElement?.tagName).toBe('INPUT');

    press('ArrowDown');
    expect(document.activeElement?.textContent).toBe('Save');
  });

  it('reports a renamed player and a save', () => {
    const { menu, handlers } = setup();
    menu.open(model);
    const input = menu.element.querySelector('input') as HTMLInputElement;

    input.value = 'Bo';
    input.dispatchEvent(new Event('change'));
    (menu.element.querySelector('.menu-panel > button') as HTMLElement).click();

    expect(input.maxLength).toBe(24);
    expect(handlers.onRename).toHaveBeenCalledWith('Bo');
    expect(handlers.onSave).toHaveBeenCalledOnce();
  });

  it('closes when the backdrop is clicked, not the panel', () => {
    const { menu, handlers } = setup();
    menu.open(model);

    (menu.element.querySelector('h2') as HTMLElement).click();
    expect(handlers.onClose).not.toHaveBeenCalled();

    menu.element.click();
    expect(handlers.onClose).toHaveBeenCalledOnce();
  });
});
