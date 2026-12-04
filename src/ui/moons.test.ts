// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import { createMoons, type MoonLevel, type MoonsModel } from './moons.ts';

function level(id: string, overrides: Partial<MoonLevel> = {}): MoonLevel {
  return {
    id,
    name: `Level ${id}`,
    stars: 0,
    locked: false,
    current: false,
    next: false,
    big: false,
    ...overrides,
  };
}

const model: MoonsModel = {
  body: 'mercury',
  name: 'Mercury',
  levels: [
    level('2.1', { stars: 3, time: 24500 }),
    level('2.2', { next: true }),
    level('2.3', { locked: true }),
    level('2.4', { locked: true, big: true }),
  ],
};

function setup() {
  const handlers = { onSelect: vi.fn(), onClose: vi.fn() };
  const moons = createMoons(handlers);
  document.body.replaceChildren(moons.element);
  const buttons = () => [
    ...moons.element.querySelectorAll<HTMLButtonElement>('.moon'),
  ];
  return { moons, handlers, buttons };
}

describe('moons', () => {
  it('is hidden until opened and closes again', () => {
    const { moons } = setup();

    expect(moons.isOpen).toBe(false);
    moons.open(model);
    expect(moons.isOpen).toBe(true);
    moons.close();
    expect(moons.isOpen).toBe(false);
  });

  it('draws the planet and one moon per level, spaced evenly round the ring', () => {
    const { moons, buttons } = setup();

    moons.open(model);

    expect(
      moons.element.querySelector<HTMLElement>('.core')?.dataset.body,
    ).toBe('mercury');
    expect(moons.element.querySelector('h2')?.textContent).toBe('Mercury');
    expect(buttons().map((b) => b.style.getPropertyValue('--a'))).toEqual([
      '0deg',
      '90deg',
      '180deg',
      '270deg',
    ]);
  });

  it('shows the level number and stars, and a padlock when locked', () => {
    const { moons, buttons } = setup();

    moons.open(model);

    const [first, , locked] = buttons();
    expect(first?.textContent).toBe('1★★★');
    expect(first?.title).toBe('2.1 Level 2.1 (★★★ 0:24.5)');
    expect(locked?.textContent).toBe('🔒');
    expect(locked?.disabled).toBe(true);
  });

  it('marks the next and big moons', () => {
    const { moons, buttons } = setup();

    moons.open(model);

    expect(buttons().map((b) => b.classList.contains('next'))).toEqual([
      false,
      true,
      false,
      false,
    ]);
    expect(buttons()[3]?.classList.contains('big')).toBe(true);
  });

  it('selects the level that was clicked', () => {
    const { moons, handlers, buttons } = setup();
    moons.open(model);

    buttons()[1]?.click();

    expect(handlers.onSelect).toHaveBeenCalledWith('2.2');
  });

  it('does not select a locked level', () => {
    const { moons, handlers, buttons } = setup();
    moons.open(model);

    buttons()[2]?.click();

    expect(handlers.onSelect).not.toHaveBeenCalled();
  });

  it('goes back when the planet or the backdrop is clicked', () => {
    const { moons, handlers } = setup();
    moons.open(model);

    moons.element.querySelector<HTMLElement>('.core')?.click();
    moons.element.click();

    expect(handlers.onClose).toHaveBeenCalledTimes(2);
  });

  it('focuses the current level, else the next one', () => {
    const { moons, buttons } = setup();

    moons.open(model);
    expect(document.activeElement).toBe(buttons()[1]);

    moons.open({
      ...model,
      levels: [level('2.1'), level('2.2', { current: true })],
    });
    expect(document.activeElement).toBe(buttons()[1]);
  });

  it('steps focus round the open moons with the arrow keys', () => {
    const { moons, buttons } = setup();
    moons.open(model);

    buttons()[1]?.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }),
    );
    expect(document.activeElement).toBe(buttons()[0]);

    buttons()[0]?.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
    );
    expect(document.activeElement).toBe(buttons()[1]);
  });
});
