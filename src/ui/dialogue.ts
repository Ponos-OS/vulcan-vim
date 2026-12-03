import type { Npc } from '../core/level/types.ts';

export interface Dialogue {
  readonly element: HTMLElement;
  show(npc: Npc | undefined): void;
}

export function createDialogue(): Dialogue {
  const element = document.createElement('aside');
  element.className = 'dialogue';
  element.hidden = true;
  element.setAttribute('role', 'status');

  return {
    element,
    show(npc) {
      element.hidden = npc === undefined;
      if (!npc) return;
      const name = document.createElement('strong');
      name.textContent = npc.name;
      const lines = npc.lines.map((line) => {
        const paragraph = document.createElement('p');
        paragraph.textContent = line;
        return paragraph;
      });
      element.replaceChildren(name, ...lines);
    },
  };
}
