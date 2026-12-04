export interface Welcome {
  readonly element: HTMLElement;
  show(): void;
  hide(): void;
}

export function createWelcome(): Welcome {
  const element = document.createElement('aside');
  element.className = 'welcome';
  element.hidden = true;
  element.setAttribute('role', 'status');
  const title = document.createElement('h1');
  title.textContent = 'Vulcan Vim';
  const hint = document.createElement('p');
  hint.textContent =
    'The Glitch is eating the Buffer. Start at the Sun and work your way out.';
  element.append(title, hint);

  return {
    element,
    show() {
      element.hidden = false;
    },
    hide() {
      element.hidden = true;
    },
  };
}
