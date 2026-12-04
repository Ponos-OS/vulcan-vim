// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';

import { createWelcome } from './welcome.ts';

describe('createWelcome', () => {
  it('is hidden until shown', () => {
    expect(createWelcome().element.hidden).toBe(true);
  });

  it('shows the game name and the premise, then hides', () => {
    const welcome = createWelcome();

    welcome.show();

    expect(welcome.element.hidden).toBe(false);
    expect(welcome.element.querySelector('h1')?.textContent).toBe('Vulcan Vim');
    expect(welcome.element.textContent).toContain('The Glitch is eating');

    welcome.hide();

    expect(welcome.element.hidden).toBe(true);
  });
});
