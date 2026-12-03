import { formatTime, starsText } from './format.ts';

export interface MenuLevel {
  readonly id: string;
  readonly name: string;
  readonly stars: number;
  readonly time?: number;
  readonly locked: boolean;
  readonly current: boolean;
}

export interface MenuWorld {
  readonly name: string;
  readonly levels: readonly MenuLevel[];
}

export interface MenuModel {
  readonly worlds: readonly MenuWorld[];
  readonly playerName: string;
}

export interface MenuHandlers {
  onSelect(levelId: string): void;
  onRename(name: string): void;
  onSave(): void;
  onClose(): void;
}

export interface Menu {
  readonly element: HTMLElement;
  readonly isOpen: boolean;
  open(model: MenuModel): void;
  close(): void;
}

export function nextFocusIndex(
  current: number,
  count: number,
  delta: 1 | -1,
): number {
  if (count === 0) {
    return -1;
  }
  if (current < 0) {
    return delta === 1 ? 0 : count - 1;
  }
  return Math.min(Math.max(current + delta, 0), count - 1);
}

export function createMenu(handlers: MenuHandlers): Menu {
  const element = document.createElement('div');
  element.className = 'menu';
  element.hidden = true;

  function focusables(): HTMLElement[] {
    return [
      ...element.querySelectorAll<HTMLElement>('button:not(:disabled), input'),
    ];
  }

  element.addEventListener('click', (event) => {
    if (event.target === element) {
      handlers.onClose();
    }
  });

  element.addEventListener('keydown', (event) => {
    const delta =
      event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
    if (delta === 0) {
      return;
    }
    event.preventDefault();
    const items = focusables();
    const at = items.indexOf(document.activeElement as HTMLElement);
    items[nextFocusIndex(at, items.length, delta)]?.focus();
  });

  function render(model: MenuModel): void {
    const panel = document.createElement('section');
    panel.className = 'menu-panel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Menu');

    const sections = model.worlds.map((world) => {
      const section = document.createElement('section');
      const title = document.createElement('h2');
      title.textContent = world.name;
      const list = document.createElement('ul');
      list.className = 'menu-levels';
      for (const level of world.levels) {
        const item = document.createElement('li');
        const choose = document.createElement('button');
        choose.type = 'button';
        choose.disabled = level.locked;
        choose.classList.toggle('current', level.current);
        const label = `${level.locked ? '🔒' : starsText(level.stars)} ${level.id} ${level.name}`;
        choose.textContent =
          level.time === undefined
            ? label
            : `${label}  ${formatTime(level.time)}`;
        choose.addEventListener('click', () => handlers.onSelect(level.id));
        item.append(choose);
        list.append(item);
      }
      section.append(title, list);
      return section;
    });

    const label = document.createElement('label');
    label.textContent = 'Player name ';
    const input = document.createElement('input');
    input.type = 'text';
    input.maxLength = 24;
    input.value = model.playerName;
    input.addEventListener('change', () => handlers.onRename(input.value));
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        input.blur();
      }
    });
    label.append(input);

    const save = document.createElement('button');
    save.type = 'button';
    save.textContent = 'Save';
    save.addEventListener('click', () => handlers.onSave());

    panel.append(...sections, label, save);
    element.replaceChildren(panel);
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
        element.querySelector<HTMLElement>('button.current:not(:disabled)') ??
        focusables()[0];
      first?.focus();
    },
    close() {
      element.hidden = true;
      (document.activeElement as HTMLElement | null)?.blur();
    },
  };
}
