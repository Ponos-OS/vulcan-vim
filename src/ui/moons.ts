import { formatTime, starsText } from './format.ts';
import { nextFocusIndex } from './menu.ts';

export interface MoonLevel {
  readonly id: string;
  readonly name: string;
  readonly stars: number;
  readonly time?: number;
  readonly locked: boolean;
  readonly current: boolean;
  readonly next: boolean;
  readonly big: boolean;
}

export interface MoonsModel {
  readonly body: string;
  readonly name: string;
  readonly levels: readonly MoonLevel[];
}

export interface MoonsHandlers {
  onSelect(levelId: string): void;
  onClose(): void;
}

export interface Moons {
  readonly element: HTMLElement;
  readonly isOpen: boolean;
  open(model: MoonsModel): void;
  close(): void;
}

const ARROWS: Readonly<Record<string, 1 | -1>> = {
  ArrowRight: 1,
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowUp: -1,
};

function createMoon(
  level: MoonLevel,
  index: number,
  count: number,
  handlers: MoonsHandlers,
): HTMLButtonElement {
  const moon = document.createElement('button');
  moon.type = 'button';
  moon.className = 'moon';
  moon.disabled = level.locked;
  moon.style.setProperty('--a', `${(360 * index) / count}deg`);
  moon.classList.toggle('current', level.current);
  moon.classList.toggle('next', level.next);
  moon.classList.toggle('big', level.big);
  const details = level.locked
    ? 'locked'
    : [starsText(level.stars), level.time && formatTime(level.time)]
        .filter(Boolean)
        .join(' ');
  moon.title = `${level.id} ${level.name} (${details})`;
  moon.setAttribute('aria-label', moon.title);

  const number = document.createElement('span');
  number.className = 'moon-number';
  number.textContent = level.locked ? '🔒' : (level.id.split('.')[1] ?? '');
  const stars = document.createElement('span');
  stars.className = 'moon-stars';
  stars.textContent = level.locked ? '' : starsText(level.stars);
  moon.append(number, stars);
  moon.addEventListener('click', () => handlers.onSelect(level.id));
  return moon;
}

export function createMoons(handlers: MoonsHandlers): Moons {
  const element = document.createElement('div');
  element.className = 'moons';
  element.hidden = true;

  function focusables(): HTMLElement[] {
    return [...element.querySelectorAll<HTMLElement>('.moon:not(:disabled)')];
  }

  element.addEventListener('click', (event) => {
    if (event.target === element) {
      handlers.onClose();
    }
  });

  element.addEventListener('keydown', (event) => {
    const delta = ARROWS[event.key];
    if (delta === undefined) {
      return;
    }
    event.preventDefault();
    const items = focusables();
    const at = items.indexOf(document.activeElement as HTMLElement);
    items[nextFocusIndex(at, items.length, delta)]?.focus();
  });

  function render({ body, name, levels }: MoonsModel): void {
    const title = document.createElement('h2');
    title.textContent = name;

    const ring = document.createElement('div');
    ring.className = 'moon-ring';

    const planet = document.createElement('button');
    planet.type = 'button';
    planet.className = 'body core';
    planet.dataset.body = body;
    planet.title = 'Back to the solar system';
    planet.setAttribute('aria-label', planet.title);
    const sphere = document.createElement('span');
    sphere.className = 'sphere';
    planet.append(sphere);
    planet.addEventListener('click', () => handlers.onClose());

    ring.append(
      planet,
      ...levels.map((level, index) =>
        createMoon(level, index, levels.length, handlers),
      ),
    );
    element.replaceChildren(title, ring);
  }

  return {
    element,
    get isOpen() {
      return !element.hidden;
    },
    open(model) {
      render(model);
      element.hidden = false;
      const first =
        element.querySelector<HTMLElement>('.moon.current:not(:disabled)') ??
        element.querySelector<HTMLElement>('.moon.next:not(:disabled)') ??
        focusables()[0];
      first?.focus();
    },
    close() {
      element.hidden = true;
      (document.activeElement as HTMLElement | null)?.blur();
    },
  };
}
