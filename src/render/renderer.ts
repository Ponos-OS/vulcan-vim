import type { Particle } from '../anim/particles.ts';
import type { Point, Pop } from '../anim/animator.ts';
import { cellKey } from '../core/buffer.ts';
import { err, ok, type Result } from '../core/result.ts';
import type { Key } from '../core/types.ts';
import type {
  HazardStyle,
  LevelData,
  LevelLayout,
} from '../core/level/types.ts';
import { backingSize } from './backing-size.ts';
import { buildAtlas, glyphRect } from './atlas.ts';
import { backdropFor, type Backdrop } from './backdrop.ts';
import { keypadCells } from './keypad.ts';
import {
  cellSizeFor,
  fitFontPx,
  measureFontRatios,
  type CellSize,
  type FontRatios,
} from './metrics.ts';
import { hazardSprites } from './hazard-sprites.ts';
import { isReady, loadNpcSprites, spriteIndexFor } from './npc-sprites.ts';
import type { Palette } from './palette.ts';

export const FONT_FAMILY =
  'ui-monospace, "JetBrains Mono", Menlo, Consolas, monospace';

const COLORS = [
  'text',
  'surface',
  'wall',
  'teal',
  'treasure',
  'magic',
  'danger',
] as const;
type ColorName = (typeof COLORS)[number];

const FIT = { min: 14, max: 64, fill: 0.8 } as const;
const PANEL_PADDING = { cols: 2, rows: 1 } as const;

export interface SceneFrame {
  readonly cursor: Point;
  readonly bumpOffset: Point;
  readonly pops: readonly Pop[];
  readonly collected: ReadonlySet<string>;
  readonly hazards: readonly (Point & { readonly style?: HazardStyle })[];
  readonly targets: readonly Point[];
  readonly cursorVisible: boolean;
  readonly embers: readonly Particle[];
}

export interface Renderer {
  setLevel(
    level: Pick<LevelData, 'text' | 'legend'>,
    layout: LevelLayout,
    backdrop: string | undefined,
    introduced: readonly Key[],
  ): void;
  resize(width: number, height: number, devicePixelRatio: number): void;
  draw(frame: SceneFrame): void;
}

interface Room {
  readonly text: readonly string[];
  readonly layout: LevelLayout;
  readonly introduced: readonly Key[];
  readonly sprites: ReadonlyMap<string, number>;
}

interface Geometry {
  readonly width: number;
  readonly height: number;
  readonly cell: CellSize;
  readonly originX: number;
  readonly originY: number;
  readonly atlas: HTMLCanvasElement;
  readonly background: HTMLCanvasElement;
}

export function createRenderer(options: {
  canvas: HTMLCanvasElement;
  palette: Palette;
}): Result<Renderer> {
  const { canvas } = options;
  const mainContext = context(canvas);
  if (!mainContext.ok) {
    return mainContext;
  }
  const ctx = mainContext.value;
  const ratios: FontRatios = measureFontRatios(ctx, FONT_FAMILY);
  let backdrop: Backdrop = backdropFor(undefined);
  let palette: Palette = { ...options.palette, surface: backdrop.surface };
  let colors = COLORS.map((name) => palette[name]);

  const npcImages = loadNpcSprites();
  const hazardImages = hazardSprites();
  let room: Room | undefined;
  let stage: { width: number; height: number; ratio: number } | undefined;
  let geometry: Geometry | undefined;
  let atlasCache:
    | { fontPx: number; surface: string; atlas: HTMLCanvasElement }
    | undefined;

  function atlasFor(fontPx: number, cell: CellSize): HTMLCanvasElement {
    if (
      atlasCache?.fontPx === fontPx &&
      atlasCache.surface === palette.surface
    ) {
      return atlasCache.atlas;
    }
    const atlas = buildAtlas(cell, fontPx, FONT_FAMILY, colors);
    atlasCache = { fontPx, surface: palette.surface, atlas };
    return atlas;
  }

  function prepare(): void {
    if (!room || !stage) {
      return;
    }
    const width = backingSize(stage.width, stage.ratio);
    const height = backingSize(stage.height, stage.ratio);
    canvas.width = width;
    canvas.height = height;
    canvas.style.width = `${stage.width}px`;
    canvas.style.height = `${stage.height}px`;

    const cols = Math.max(...room.text.map((line) => line.length), 1);
    const rows = room.text.length;
    const fontCss = fitFontPx(
      {
        cols: cols + 2 * PANEL_PADDING.cols,
        rows: rows + 2 * PANEL_PADDING.rows,
      },
      { width: stage.width, height: stage.height },
      ratios,
      FIT,
    );
    const fontPx = Math.round(fontCss * (width / stage.width));
    const cell = cellSizeFor(fontPx, ratios);
    const originX = Math.round((width - cols * cell.width) / 2);
    const originY = Math.round((height - rows * cell.height) / 2);
    const atlas = atlasFor(fontPx, cell);
    const background = document.createElement('canvas');
    background.width = width;
    background.height = height;
    const partial = {
      width,
      height,
      cell,
      originX,
      originY,
      atlas,
      background,
    };
    paintBackground(offscreenContext(background), room, partial);
    geometry = partial;
  }

  function glyph(
    target: CanvasRenderingContext2D,
    g: Geometry,
    color: ColorName,
    char: string,
    x: number,
    y: number,
  ): void {
    const rect = glyphRect(g.cell, COLORS.indexOf(color), char);
    target.drawImage(
      g.atlas,
      rect.sx,
      rect.sy,
      rect.sw,
      rect.sh,
      Math.round(x),
      Math.round(y),
      g.cell.width,
      g.cell.height,
    );
  }

  function paintBackground(
    target: CanvasRenderingContext2D,
    current: Room,
    g: Geometry,
  ): void {
    const sky = target.createLinearGradient(0, 0, 0, g.height);
    sky.addColorStop(0, backdrop.skyTop);
    sky.addColorStop(1, backdrop.skyBottom);
    target.fillStyle = sky;
    target.fillRect(0, 0, g.width, g.height);

    const glow = target.createRadialGradient(
      g.width / 2,
      0,
      0,
      g.width / 2,
      0,
      g.height * 0.9,
    );
    glow.addColorStop(0, backdrop.glow);
    glow.addColorStop(1, 'transparent');
    target.globalAlpha = 0.35;
    target.fillStyle = glow;
    target.fillRect(0, 0, g.width, g.height);
    target.globalAlpha = 1;

    const cols = Math.max(...current.text.map((line) => line.length), 1);
    const padX = PANEL_PADDING.cols * g.cell.width;
    const padY = PANEL_PADDING.rows * g.cell.height;
    target.fillStyle = palette.surface;
    target.fillRect(
      g.originX - padX,
      g.originY - padY,
      cols * g.cell.width + 2 * padX,
      current.text.length * g.cell.height + 2 * padY,
    );

    current.text.forEach((line, row) => {
      [...line].forEach((char, col) => {
        if (char === ' ') {
          return;
        }
        glyph(
          target,
          g,
          'text',
          char,
          g.originX + col * g.cell.width,
          g.originY + row * g.cell.height,
        );
      });
    });
    for (const wall of current.layout.walls) {
      glyph(
        target,
        g,
        'wall',
        '#',
        g.originX + wall.col * g.cell.width,
        g.originY + wall.row * g.cell.height,
      );
    }
    paintKeypad(target, current, g);
  }

  function paintKeypad(
    target: CanvasRenderingContext2D,
    current: Room,
    g: Geometry,
  ): void {
    const size = {
      rows: current.text.length,
      cols: Math.max(...current.text.map((line) => line.length), 1),
    };
    const inset = Math.max(Math.round(g.cell.width / 8), 1);
    for (const cell of keypadCells(
      current.layout.start,
      current.introduced,
      size,
    )) {
      const x = g.originX + cell.col * g.cell.width;
      const y = g.originY + cell.row * g.cell.height;
      target.globalAlpha = 0.35;
      target.fillStyle = palette.wall;
      target.fillRect(
        Math.round(x) + inset,
        Math.round(y) + inset,
        g.cell.width - 2 * inset,
        g.cell.height - 2 * inset,
      );
      target.globalAlpha = 1;
      glyph(target, g, 'treasure', cell.key, x, y);
    }
  }

  function draw(frame: SceneFrame): void {
    if (!room || !geometry) {
      return;
    }
    const g = geometry;
    const { layout, text } = room;
    ctx.drawImage(g.background, 0, 0);

    const at = (col: number, row: number): [number, number] => [
      g.originX + col * g.cell.width,
      g.originY + row * g.cell.height,
    ];

    if (layout.goal) {
      mark(g, 'magic', '*', layout.goal, text);
    }
    for (const target of frame.targets) {
      mark(g, 'magic', '*', { row: target.y, col: target.x }, text);
    }
    for (const coin of layout.coins) {
      if (frame.collected.has(cellKey(coin.row, coin.col))) {
        continue;
      }
      mark(g, 'treasure', 'o', coin, text);
    }
    for (const [letter, npc] of layout.npcs) {
      const image = npcImages[room.sprites.get(letter) ?? -1];
      if (isReady(image)) {
        drawSprite(image, g, ...at(npc.col, npc.row));
        continue;
      }
      glyph(ctx, g, 'teal', letter, ...at(npc.col, npc.row));
    }

    for (const hazard of frame.hazards) {
      const cell = { row: hazard.y, col: hazard.x };
      const creature = hazard.style && hazardImages.get(hazard.style);
      if (isReady(creature)) {
        const [x, y] = at(cell.col, cell.row);
        ctx.fillStyle = palette.surface;
        ctx.fillRect(Math.round(x), Math.round(y), g.cell.width, g.cell.height);
        drawSprite(creature, g, x, y);
        continue;
      }
      mark(g, 'danger', '!', cell, text);
    }

    drawPops(frame.pops, g);
    drawCursor(frame, g, text);
    drawEmbers(frame.embers, g);
  }

  function drawSprite(
    image: HTMLImageElement,
    g: Geometry,
    x: number,
    y: number,
  ): void {
    const scale = Math.min(
      g.cell.width / image.naturalWidth,
      g.cell.height / image.naturalHeight,
    );
    const width = image.naturalWidth * scale;
    const height = image.naturalHeight * scale;
    ctx.drawImage(
      image,
      Math.round(x + (g.cell.width - width) / 2),
      Math.round(y + (g.cell.height - height) / 2),
      Math.round(width),
      Math.round(height),
    );
  }

  function mark(
    g: Geometry,
    color: ColorName,
    symbol: string,
    cell: { row: number; col: number },
    text: readonly string[],
  ): void {
    const [x, y] = [
      g.originX + cell.col * g.cell.width,
      g.originY + cell.row * g.cell.height,
    ];
    const letter = text[cell.row]?.[cell.col];
    if (letter === undefined || letter === ' ') {
      glyph(ctx, g, color, symbol, x, y);
      return;
    }
    ctx.fillStyle = palette.surface;
    ctx.fillRect(Math.round(x), Math.round(y), g.cell.width, g.cell.height);
    glyph(ctx, g, color, letter, x, y);
  }

  function drawPops(pops: readonly Pop[], g: Geometry): void {
    ctx.strokeStyle = palette.treasure;
    ctx.lineWidth = Math.max(g.cell.width / 10, 1);
    for (const pop of pops) {
      const [x, y] = [
        g.originX + (pop.col + 0.5) * g.cell.width,
        g.originY + (pop.row + 0.5) * g.cell.height,
      ];
      ctx.globalAlpha = 1 - pop.progress;
      ctx.beginPath();
      ctx.arc(x, y, g.cell.width * (0.3 + 0.6 * pop.progress), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function drawCursor(
    frame: SceneFrame,
    g: Geometry,
    text: readonly string[],
  ): void {
    const col = frame.cursor.x + frame.bumpOffset.x;
    const row = frame.cursor.y + frame.bumpOffset.y;
    const x = g.originX + col * g.cell.width;
    const y = g.originY + row * g.cell.height;
    const under =
      text[Math.round(frame.cursor.y)]?.[Math.round(frame.cursor.x)];
    const hasGlyph = under !== undefined && under !== ' ';

    if (!frame.cursorVisible) {
      if (hasGlyph) {
        glyph(ctx, g, 'text', under, x, y);
      }
      return;
    }
    ctx.fillStyle = palette.cursor;
    ctx.fillRect(Math.round(x), Math.round(y), g.cell.width, g.cell.height);
    if (hasGlyph) {
      glyph(ctx, g, 'surface', under, x, y);
    }
  }

  function drawEmbers(embers: readonly Particle[], g: Geometry): void {
    ctx.fillStyle = backdrop.embers;
    const unit = stage?.ratio ?? 1;
    for (const ember of embers) {
      if (!ember.active) {
        continue;
      }
      ctx.globalAlpha = Math.min(ember.life / 1500, 1) * 0.8;
      ctx.fillRect(
        ember.x * g.width,
        ember.y * g.height,
        ember.size * unit,
        ember.size * unit,
      );
    }
    ctx.globalAlpha = 1;
  }

  return ok({
    setLevel(level, layout, backdropName, introduced) {
      backdrop = backdropFor(backdropName);
      palette = { ...options.palette, surface: backdrop.surface };
      colors = COLORS.map((name) => palette[name]);
      const sprites = new Map<string, number>();
      for (const letter of layout.npcs.keys()) {
        const name = level.legend?.[letter]?.name ?? letter;
        sprites.set(letter, spriteIndexFor(name));
      }
      room = { text: level.text, layout, introduced, sprites };
      prepare();
    },
    resize(width, height, devicePixelRatio) {
      stage = { width, height, ratio: devicePixelRatio };
      prepare();
    },
    draw,
  });
}

function context(target: HTMLCanvasElement): Result<CanvasRenderingContext2D> {
  const ctx = target.getContext('2d');
  return ctx ? ok(ctx) : err(new Error('2D canvas is not available'));
}

function offscreenContext(target: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = target.getContext('2d');
  if (!ctx) {
    throw new Error('2D canvas is not available');
  }
  return ctx;
}
