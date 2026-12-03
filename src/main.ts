import { detectInputCapabilities, needsKeyboard } from './ui/keyboard.ts';

const app = document.getElementById('app');
if (app) {
  app.textContent = needsKeyboard(detectInputCapabilities(window))
    ? 'Vulcan Vim needs a physical keyboard.'
    : 'Vulcan Vim';
}
