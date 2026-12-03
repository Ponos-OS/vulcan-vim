import type { Npc } from '../core/level/types.ts';

export const PLAYER_NAME_PLACEHOLDER = '{playerName}';

export interface Dialogue {
  readonly element: HTMLElement;
  show(npc: Npc | undefined, playerName: string): void;
}

export function createDialogue(): Dialogue {
  const element = document.createElement('aside');
  element.className = 'dialogue';
  element.hidden = true;
  element.setAttribute('role', 'status');

  return {
    element,
    show(npc, playerName) {
      element.hidden = npc === undefined;
      if (!npc) {
        return;
      }
      const name = document.createElement('strong');
      name.textContent = npc.name;
      const lines = npc.lines.map((line) => {
        const paragraph = document.createElement('p');
        paragraph.textContent = line.replaceAll(
          PLAYER_NAME_PLACEHOLDER,
          playerName,
        );
        return paragraph;
      });
      element.replaceChildren(name, ...lines);
    },
  };
}
