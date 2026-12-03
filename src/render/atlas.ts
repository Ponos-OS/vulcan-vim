import type { CellSize } from './metrics.ts';

const FIRST_GLYPH = 0x20;
const LAST_GLYPH = 0x7e;
export const GLYPH_COUNT = LAST_GLYPH - FIRST_GLYPH + 1;
const FALLBACK = '?'.charCodeAt(0);

export interface GlyphRect {
  readonly sx: number;
  readonly sy: number;
  readonly sw: number;
  readonly sh: number;
}

export function glyphIndex(char: string): number {
  const code = char.codePointAt(0) ?? FALLBACK;
  const printable = code >= FIRST_GLYPH && code <= LAST_GLYPH;
  return (printable ? code : FALLBACK) - FIRST_GLYPH;
}

export function glyphRect(
  cell: CellSize,
  colourIndex: number,
  char: string,
): GlyphRect {
  return {
    sx: glyphIndex(char) * cell.width,
    sy: colourIndex * cell.height,
    sw: cell.width,
    sh: cell.height,
  };
}

export function buildAtlas(
  cell: CellSize,
  fontPx: number,
  family: string,
  colours: readonly string[],
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = GLYPH_COUNT * cell.width;
  canvas.height = colours.length * cell.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('2D canvas is not available');
  }

  ctx.font = `${fontPx}px ${family}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  colours.forEach((colour, colourIndex) => {
    ctx.fillStyle = colour;
    for (let index = 0; index < GLYPH_COUNT; index++) {
      const char = String.fromCharCode(FIRST_GLYPH + index);
      ctx.fillText(
        char,
        index * cell.width + cell.width / 2,
        colourIndex * cell.height + cell.height / 2,
      );
    }
  });
  return canvas;
}
