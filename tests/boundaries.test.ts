import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

const FORBIDDEN_FROM_CORE = ['render', 'anim', 'ui'];
const IMPORT_SPECIFIER =
  /(?:from\s+|import\s*\(\s*|import\s+)['"]([^'"]+)['"]/g;

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      return sourceFiles(path);
    }
    return path.endsWith('.ts') ? [path] : [];
  });
}

describe('core boundary', () => {
  it('does not import from render, anim or ui', () => {
    const violations = sourceFiles('src/core').flatMap((file) =>
      [...readFileSync(file, 'utf8').matchAll(IMPORT_SPECIFIER)]
        .map((match) => match[1] ?? '')
        .filter((specifier) =>
          FORBIDDEN_FROM_CORE.some((layer) =>
            new RegExp(`(^|/)${layer}(/|$)`).test(specifier),
          ),
        )
        .map((specifier) => `${file} imports ${specifier}`),
    );

    expect(violations).toEqual([]);
  });
});

describe('level runtime', () => {
  it('names no goal kind, so a new kind of puzzle needs no change to play()', () => {
    const source = readFileSync('src/core/level/play.ts', 'utf8');

    expect(source).not.toMatch(/goals\/(?!index|types)/);
    expect(source).not.toMatch(/kind\s*===/);
  });
});
