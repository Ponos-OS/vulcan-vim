// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import { createHud, type HudView } from './hud.ts';

const view: HudView = {
  levelId: '1.2',
  levelName: 'Down the Page',
  keystrokes: 7,
  par: 8,
  lastKey: 'j',
  lastKeyLocked: false,
  progress: '',
  time: '',
  playerName: 'Ada',
  notice: '',
};

describe('hud', () => {
  it('shows the level, counter, last key and player', () => {
    const hud = createHud({ onRename: vi.fn(), onSave: vi.fn() });

    hud.update(view);

    const text = hud.element.textContent;
    expect(text).toContain('1.2 Down the Page');
    expect(text).toContain('7 / 8');
    expect((hud.element.querySelector('input') as HTMLInputElement).value).toBe(
      'Ada',
    );
    expect(hud.element.querySelector('kbd')?.textContent).toBe('j');
  });

  it('hides the keycap before any key and marks a locked key', () => {
    const hud = createHud({ onRename: vi.fn(), onSave: vi.fn() });
    const keycap = hud.element.querySelector('kbd') as HTMLElement;

    hud.update({ ...view, lastKey: undefined });
    expect(keycap.hidden).toBe(true);

    hud.update({ ...view, lastKey: 'w', lastKeyLocked: true });
    expect(keycap.hidden).toBe(false);
    expect(keycap.classList.contains('locked')).toBe(true);

    hud.update(view);
    expect(keycap.classList.contains('locked')).toBe(false);
  });

  it('shows progress only when there is some', () => {
    const hud = createHud({ onRename: vi.fn(), onSave: vi.fn() });
    const progress = hud.element.querySelector('.hud-progress') as HTMLElement;

    hud.update(view);
    expect(progress.hidden).toBe(true);

    hud.update({ ...view, progress: '4 / 12' });
    expect(progress.hidden).toBe(false);
    expect(progress.textContent).toBe('4 / 12');
  });

  it('shows the time only when there is one', () => {
    const hud = createHud({ onRename: vi.fn(), onSave: vi.fn() });
    const time = hud.element.querySelector('.hud-time') as HTMLElement;

    hud.update(view);
    expect(time.hidden).toBe(true);

    hud.update({ ...view, time: '0:12.3' });
    expect(time.hidden).toBe(false);
    expect(time.textContent).toBe('0:12.3');
  });

  it('links to the how to play, cheat sheet and about pages', () => {
    const hud = createHud({ onRename: vi.fn(), onSave: vi.fn() });

    const links = [...hud.element.querySelectorAll('a')].map((link) => [
      link.textContent,
      link.getAttribute('href'),
    ]);

    expect(links).toEqual([
      ['How to play', './how-to-play.html'],
      ['Cheat sheet', './cheat-sheet.html'],
      ['About', './about.html'],
    ]);
  });

  it('gives focus back to the game after a link is clicked', () => {
    const hud = createHud({ onRename: vi.fn(), onSave: vi.fn() });
    document.body.append(hud.element);
    const link = hud.element.querySelector('a') as HTMLAnchorElement;
    link.addEventListener('click', (event) => event.preventDefault());
    link.focus();

    link.click();

    expect(document.activeElement).not.toBe(link);
  });

  it('shows a notice', () => {
    const hud = createHud({ onRename: vi.fn(), onSave: vi.fn() });

    hud.update({ ...view, notice: 'Saved' });

    expect(hud.element.querySelector('[role=status]')?.textContent).toBe(
      'Saved',
    );
  });

  it('calls save and drops focus after a click', () => {
    const onSave = vi.fn();
    const hud = createHud({ onRename: vi.fn(), onSave });
    document.body.append(hud.element);
    const save = hud.element.querySelector('button') as HTMLButtonElement;

    save.focus();
    save.click();

    expect(onSave).toHaveBeenCalledOnce();
    expect(document.activeElement).not.toBe(save);
  });

  it('has no map button', () => {
    const hud = createHud({ onRename: vi.fn(), onSave: vi.fn() });

    expect(
      [...hud.element.querySelectorAll('button')].map((b) => b.textContent),
    ).toEqual(['Save']);
  });

  describe('player name', () => {
    function setup() {
      const onRename = vi.fn();
      const hud = createHud({ onRename, onSave: vi.fn() });
      document.body.replaceChildren(hud.element);
      hud.update(view);
      const input = hud.element.querySelector('input') as HTMLInputElement;
      return { hud, onRename, input };
    }

    it('limits the length', () => {
      expect(setup().input.maxLength).toBe(24);
    });

    it('reports an edited name', () => {
      const { input, onRename } = setup();

      input.value = 'Bo';
      input.dispatchEvent(new Event('change'));

      expect(onRename).toHaveBeenCalledWith('Bo');
    });

    it('leaves what the player is typing alone while focused', () => {
      const { hud, input } = setup();
      input.focus();
      input.value = 'Bo';

      hud.update(view);

      expect(input.value).toBe('Bo');
    });

    it('shows the saved name again once unfocused', () => {
      const { hud, input } = setup();
      input.focus();
      input.value = '   ';
      input.blur();

      hud.update({ ...view, playerName: 'hjkl Enjoyer' });

      expect(input.value).toBe('hjkl Enjoyer');
    });

    it('drops focus on Enter and Escape', () => {
      const { input } = setup();
      for (const key of ['Enter', 'Escape']) {
        input.focus();
        input.dispatchEvent(new KeyboardEvent('keydown', { key }));
        expect(document.activeElement).not.toBe(input);
      }
    });
  });
});
