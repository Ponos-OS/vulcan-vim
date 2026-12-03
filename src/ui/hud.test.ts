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
    const hud = createHud({ onMap: vi.fn(), onSave: vi.fn() });

    hud.update(view);

    const text = hud.element.textContent;
    expect(text).toContain('1.2 Down the Page');
    expect(text).toContain('7 / 8');
    expect(text).toContain('Ada');
    expect(hud.element.querySelector('kbd')?.textContent).toBe('j');
  });

  it('hides the keycap before any key and marks a locked key', () => {
    const hud = createHud({ onMap: vi.fn(), onSave: vi.fn() });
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
    const hud = createHud({ onMap: vi.fn(), onSave: vi.fn() });
    const progress = hud.element.querySelector('.hud-progress') as HTMLElement;

    hud.update(view);
    expect(progress.hidden).toBe(true);

    hud.update({ ...view, progress: '4 / 12' });
    expect(progress.hidden).toBe(false);
    expect(progress.textContent).toBe('4 / 12');
  });

  it('shows the time only when there is one', () => {
    const hud = createHud({ onMap: vi.fn(), onSave: vi.fn() });
    const time = hud.element.querySelector('.hud-time') as HTMLElement;

    hud.update(view);
    expect(time.hidden).toBe(true);

    hud.update({ ...view, time: '0:12.3' });
    expect(time.hidden).toBe(false);
    expect(time.textContent).toBe('0:12.3');
  });

  it('shows a notice', () => {
    const hud = createHud({ onMap: vi.fn(), onSave: vi.fn() });

    hud.update({ ...view, notice: 'Saved' });

    expect(hud.element.querySelector('[role=status]')?.textContent).toBe(
      'Saved',
    );
  });

  it('calls the handlers and drops focus after a click', () => {
    const onMap = vi.fn();
    const onSave = vi.fn();
    const hud = createHud({ onMap, onSave });
    document.body.append(hud.element);
    const [map, save] = [...hud.element.querySelectorAll('button')];

    map?.focus();
    map?.click();
    save?.click();

    expect(onMap).toHaveBeenCalledOnce();
    expect(onSave).toHaveBeenCalledOnce();
    expect(document.activeElement).not.toBe(map);
  });
});
