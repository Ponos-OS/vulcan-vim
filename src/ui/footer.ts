import { pageLink } from './hud.ts';

export function createFooter(): HTMLElement {
  const element = document.createElement('footer');
  element.className = 'footer';
  element.append(pageLink('Privacy policy', './privacy.html'));
  return element;
}
