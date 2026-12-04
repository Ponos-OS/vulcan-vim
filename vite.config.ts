import { resolve } from 'node:path';

import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: './',
  build: {
    target: 'es2023',
    sourcemap: false,
    rollupOptions: {
      input: Object.fromEntries(
        ['index', 'about', 'how-to-play', 'cheat-sheet', 'privacy'].map(
          (name) => [name, resolve(import.meta.dirname, `${name}.html`)],
        ),
      ),
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'tests/**/*.test.ts'],
  },
});
