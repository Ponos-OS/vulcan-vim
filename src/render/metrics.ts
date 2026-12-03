export interface FontRatios {
  readonly advance: number;
  readonly lineHeight: number;
}

export interface CellSize {
  readonly width: number;
  readonly height: number;
}

export interface FitOptions {
  readonly min: number;
  readonly max: number;
  readonly fill: number;
}

const LINE_HEIGHT_RATIO = 1.4;
const MEASURE_PX = 100;

export function cellSizeFor(fontPx: number, ratios: FontRatios): CellSize {
  return {
    width: Math.max(Math.round(fontPx * ratios.advance), 1),
    height: Math.max(Math.round(fontPx * ratios.lineHeight), 1),
  };
}

export function fitFontPx(
  room: { cols: number; rows: number },
  area: CellSize,
  ratios: FontRatios,
  { min, max, fill }: FitOptions,
): number {
  for (let fontPx = max; fontPx > min; fontPx--) {
    const cell = cellSizeFor(fontPx, ratios);
    const fits =
      room.cols * cell.width <= area.width * fill &&
      room.rows * cell.height <= area.height * fill;
    if (fits) {
      return fontPx;
    }
  }
  return min;
}

export function measureFontRatios(
  ctx: { font: string; measureText(text: string): { width: number } },
  family: string,
): FontRatios {
  ctx.font = `${MEASURE_PX}px ${family}`;
  return {
    advance: ctx.measureText('M').width / MEASURE_PX,
    lineHeight: LINE_HEIGHT_RATIO,
  };
}
