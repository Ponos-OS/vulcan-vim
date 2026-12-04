// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';

import { createFooter } from './footer.ts';

describe('footer', () => {
  it('links to the privacy policy in a new tab', () => {
    const link = createFooter().querySelector('a') as HTMLAnchorElement;

    expect(link.textContent).toBe('Privacy policy');
    expect(link.getAttribute('href')).toBe('./privacy.html');
    expect(link.target).toBe('_blank');
    expect(link.rel).toBe('noopener');
  });
});
