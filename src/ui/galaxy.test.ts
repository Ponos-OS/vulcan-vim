// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import { BODY_NAMES, createGalaxy, type GalaxyBody } from './galaxy.ts';

function bodies(open: number[], current: number): GalaxyBody[] {
  return BODY_NAMES.map((name, index) => ({
    number: index + 1,
    name,
    open: open.includes(index + 1),
    current: index + 1 === current,
  }));
}

function setup(variant: 'full' | 'mini' = 'full') {
  const onWorld = vi.fn();
  const galaxy = createGalaxy({ onWorld }, variant);
  document.body.replaceChildren(galaxy.element);
  const button = (name: string) =>
    galaxy.element.querySelector<HTMLButtonElement>(
      `button[aria-label="${name}"]`,
    ) as HTMLButtonElement;
  return { galaxy, onWorld, button };
}

describe('galaxy', () => {
  it('draws the sun and the eight planets in order from the sun', () => {
    const { galaxy } = setup();

    const labels = [...galaxy.element.querySelectorAll('button')].map(
      (button) => button.getAttribute('aria-label'),
    );

    expect(labels).toEqual([
      'Sun',
      'Mercury',
      'Venus',
      'Earth',
      'Mars',
      'Jupiter',
      'Saturn',
      'Uranus',
      'Neptune',
    ]);
  });

  it('gives every body a sphere to paint and a name to style by', () => {
    const { galaxy } = setup();

    const buttons = [...galaxy.element.querySelectorAll('button')];

    expect(buttons.every((b) => b.querySelector('.sphere'))).toBe(true);
    expect(buttons.map((b) => (b as HTMLElement).dataset.body)).toEqual([
      'sun',
      'mercury',
      'venus',
      'earth',
      'mars',
      'jupiter',
      'saturn',
      'uranus',
      'neptune',
    ]);
  });

  it('applies the variant as a class', () => {
    expect(setup('mini').galaxy.element.classList.contains('mini')).toBe(true);
  });

  it('only lets open worlds be selected', () => {
    const { galaxy, onWorld, button } = setup();
    galaxy.update(bodies([1, 2], 1));

    button('Sun').click();
    button('Mercury').click();
    button('Venus').click();

    expect(onWorld.mock.calls).toEqual([[1], [2]]);
    expect(button('Venus').disabled).toBe(true);
    expect(button('Venus').title).toBe('Venus (locked)');
  });

  it('marks the current world', () => {
    const { galaxy, button } = setup();

    galaxy.update(bodies([1, 2], 2));

    expect(button('Mercury').classList.contains('current')).toBe(true);
    expect(button('Sun').classList.contains('current')).toBe(false);
  });

  it('reopens a body when it unlocks', () => {
    const { galaxy, button } = setup();
    galaxy.update(bodies([1], 1));
    galaxy.update(bodies([1, 2], 1));

    expect(button('Mercury').disabled).toBe(false);
  });
});
