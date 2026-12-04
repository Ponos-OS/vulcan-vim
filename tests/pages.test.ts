import { existsSync, readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

const PAGES = [
  'index',
  'about',
  'how-to-play',
  'cheat-sheet',
  'privacy',
] as const;

describe('static pages', () => {
  it.each(PAGES)('%s.html exists and has a title', (name) => {
    const html = readFileSync(`${name}.html`, 'utf8');

    expect(html).toMatch(/<title>.+<\/title>/);
  });

  it.each(PAGES.slice(1))(
    '%s.html links to every other page that exists',
    (name) => {
      const html = readFileSync(`${name}.html`, 'utf8');
      const targets = [...html.matchAll(/href="\.\/([\w-]+\.html)"/g)].map(
        (match) => match[1] ?? '',
      );

      expect(targets).toContain('privacy.html');
      expect(targets.every((target) => existsSync(target))).toBe(true);
    },
  );
});
