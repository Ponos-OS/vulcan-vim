import { err, ok, type Result } from '../core/result.ts';

export const PALETTE_NAMES = [
  'void',
  'surface',
  'elevated',
  'cursor',
  'forest',
  'teal',
  'treasure',
  'magic',
  'danger',
  'text',
  'wall',
] as const;

export type Palette = Readonly<Record<(typeof PALETTE_NAMES)[number], string>>;

export function readPalette(
  getVariable: (name: string) => string,
): Result<Palette> {
  const entries: (readonly [string, string])[] = [];
  for (const name of PALETTE_NAMES) {
    const value = getVariable(`--${name}`).trim();
    if (!value) {
      return err(new Error(`CSS variable --${name} is not set`));
    }
    entries.push([name, value]);
  }
  return ok(Object.fromEntries(entries) as Palette);
}
