import { MAX_NAME_LENGTH } from '../save/save.ts';
import { counterText, keycapLabel } from './format.ts';

export interface HudView {
  readonly levelId: string;
  readonly levelName: string;
  readonly keystrokes: number;
  readonly par: number;
  readonly lastKey: string | undefined;
  readonly lastKeyLocked: boolean;
  readonly progress: string;
  readonly time: string;
  readonly playerName: string;
  readonly notice: string;
}

export interface HudHandlers {
  onRename(name: string): void;
  onSave(): void;
}

export interface Hud {
  readonly element: HTMLElement;
  update(view: HudView): void;
}

function span(className: string): HTMLSpanElement {
  const element = document.createElement('span');
  element.className = className;
  return element;
}

function button(label: string, onClick: () => void): HTMLButtonElement {
  const element = document.createElement('button');
  element.type = 'button';
  element.textContent = label;
  element.addEventListener('click', () => {
    element.blur();
    onClick();
  });
  return element;
}

const PAGES = [
  { label: 'How to play', href: './how-to-play.html' },
  { label: 'Cheat sheet', href: './cheat-sheet.html' },
  { label: 'About', href: './about.html' },
] as const;

export function pageLink(label: string, href: string): HTMLAnchorElement {
  const element = document.createElement('a');
  element.textContent = label;
  element.href = href;
  element.target = '_blank';
  element.rel = 'noopener';
  element.addEventListener('click', () => element.blur());
  return element;
}

export function createHud(handlers: HudHandlers): Hud {
  const element = document.createElement('header');
  element.className = 'hud';

  const level = span('hud-level');
  const counter = span('hud-counter');
  const progress = span('hud-progress');
  progress.title = 'Progress';
  const time = span('hud-time');
  const keycap = document.createElement('kbd');
  keycap.className = 'hud-key';
  const name = document.createElement('input');
  name.className = 'hud-name';
  name.type = 'text';
  name.maxLength = MAX_NAME_LENGTH;
  name.setAttribute('aria-label', 'Player name');
  name.addEventListener('change', () => handlers.onRename(name.value));
  name.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === 'Escape') {
      name.blur();
    }
  });
  const notice = span('hud-notice');
  notice.setAttribute('role', 'status');

  counter.title = 'Keystrokes / par';
  element.append(
    level,
    counter,
    progress,
    time,
    keycap,
    notice,
    name,
    button('Save', handlers.onSave),
    ...PAGES.map((page) => pageLink(page.label, page.href)),
  );

  return {
    element,
    update(view) {
      level.textContent = `${view.levelId} ${view.levelName}`;
      counter.textContent = counterText(view.keystrokes, view.par);
      progress.textContent = view.progress;
      progress.hidden = view.progress === '';
      time.textContent = view.time;
      time.hidden = view.time === '';
      keycap.textContent = keycapLabel(view.lastKey);
      keycap.hidden = view.lastKey === undefined;
      keycap.classList.toggle('locked', view.lastKeyLocked);
      if (document.activeElement !== name) {
        name.value = view.playerName;
      }
      notice.textContent = view.notice;
    },
  };
}
