// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';

import { createDialogue } from './dialogue.ts';

const scribe = { name: 'Scribe', lines: ['Hello.', 'Bye.'] };

describe('dialogue', () => {
  it('starts hidden', () => {
    expect(createDialogue().element.hidden).toBe(true);
  });

  it('shows the name and every line', () => {
    const dialogue = createDialogue();

    dialogue.show(scribe, 'Ada');

    expect(dialogue.element.hidden).toBe(false);
    expect(dialogue.element.querySelector('strong')?.textContent).toBe(
      'Scribe',
    );
    expect(
      [...dialogue.element.querySelectorAll('p')].map((p) => p.textContent),
    ).toEqual(['Hello.', 'Bye.']);
  });

  it('shows the same text each time and hides again', () => {
    const dialogue = createDialogue();

    dialogue.show(scribe, 'Ada');
    const first = dialogue.element.innerHTML;
    dialogue.show(undefined, 'Ada');
    expect(dialogue.element.hidden).toBe(true);

    dialogue.show(scribe, 'Ada');
    expect(dialogue.element.innerHTML).toBe(first);
  });

  it('replaces the player name placeholder in every line', () => {
    const dialogue = createDialogue();

    dialogue.show(
      { name: 'Scribe', lines: ['Hi {playerName}.', '{playerName}, bye.'] },
      'Ada',
    );

    expect(
      [...dialogue.element.querySelectorAll('p')].map((p) => p.textContent),
    ).toEqual(['Hi Ada.', 'Ada, bye.']);
  });

  it('renders text, not markup', () => {
    const dialogue = createDialogue();

    dialogue.show({ name: 'x', lines: ['<b>hi</b>'] }, 'Ada');

    expect(dialogue.element.querySelector('b')).toBeNull();
  });
});
