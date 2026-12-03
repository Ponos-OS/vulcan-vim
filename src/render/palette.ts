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

export function readPalette(getVariable: (name: string) => string): Palette {
  const entries = PALETTE_NAMES.map((name) => {
    const value = getVariable(`--${name}`).trim();
    if (!value) {
      throw new Error(`CSS variable --${name} is not set`);
    }
    return [name, value] as const;
  });
  return Object.fromEntries(entries) as Palette;
}
