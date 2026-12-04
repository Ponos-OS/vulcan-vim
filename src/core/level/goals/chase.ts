import { cellKey } from '../../buffer.ts';
import type { Position } from '../../types.ts';
import { HAZARD_SPRITES, type HazardStyle, type LevelEvent } from '../types.ts';
import { defineGoalRule } from './types.ts';

export const GLITCH_STEP_MS = 500;

// Up, left, down, right: the order that breaks ties between equally close cells.
const HEADINGS: readonly Position[] = [
  { row: -1, col: 0 },
  { row: 0, col: -1 },
  { row: 1, col: 0 },
  { row: 0, col: 1 },
];
const START_HEADING = HEADINGS[1] as Position;

interface Glitch {
  readonly at: Position;
  readonly heading: Position;
  readonly route: readonly Position[];
  readonly stop: number;
  readonly style?: HazardStyle;
}

interface ChaseState {
  readonly glitches: readonly Glitch[];
  readonly reached: boolean;
}

export const chase = defineGoalRule<ChaseState>({
  validate: ({ goal }, { patrols = [] }) => [
    ...(patrols.length > 0 ? [] : ['chase needs at least one patrol']),
    ...(patrols.every(({ route }) => route.length > 0)
      ? []
      : ['every patrol needs a non-empty route']),
    ...patrols.flatMap(({ style }) => styleProblems(style)),
    ...(goal ? [] : ['chase needs a "*" marker']),
  ],
  start: (_layout, { patrols = [] }) => ({
    glitches: patrols.map(({ at, route, style }) => ({
      at: toPosition(at),
      heading: START_HEADING,
      route: route.map(toPosition),
      stop: 0,
      style,
    })),
    reached: false,
  }),
  update: (goal, { layout, cursor }) => {
    if (layout.goal && sameCell(layout.goal, cursor)) {
      return { goal: { ...goal, reached: true }, events: [] };
    }
    return { goal, events: touches(goal, cursor) };
  },
  tickMs: GLITCH_STEP_MS,
  tick: (goal, { layout, cursor }) => {
    const walls = new Set(layout.walls.map((w) => cellKey(w.row, w.col)));
    const next = {
      ...goal,
      glitches: goal.glitches.map((glitch) => advance(glitch, walls)),
    };
    return { goal: next, events: touches(next, cursor) };
  },
  isComplete: (goal) => goal.reached,
  hazards: (goal) => goal.glitches.map((glitch) => glitch.at),
  hazardStyles: (goal) => goal.glitches.map((glitch) => glitch.style),
});

const HEX_COLOR = /^#[0-9a-f]{6}$/i;

function styleProblems(style: HazardStyle | undefined): string[] {
  if (!style) {
    return [];
  }
  return [
    ...(HAZARD_SPRITES.includes(style.sprite)
      ? []
      : [`unknown patrol sprite "${style.sprite}"`]),
    ...(HEX_COLOR.test(style.color)
      ? []
      : [`patrol color "${style.color}" must look like #rrggbb`]),
  ];
}

function toPosition([row, col]: readonly [number, number]): Position {
  return { row, col };
}

function sameCell(a: Position, b: Position): boolean {
  return a.row === b.row && a.col === b.col;
}

function touches(goal: ChaseState, cursor: Position): LevelEvent[] {
  return goal.glitches.some((glitch) => sameCell(glitch.at, cursor))
    ? [{ type: 'caught' }]
    : [];
}

function distanceSteps(a: Position, b: Position): number {
  return Math.abs(a.row - b.row) + Math.abs(a.col - b.col);
}

function distanceSquared(a: Position, b: Position): number {
  return (a.row - b.row) ** 2 + (a.col - b.col) ** 2;
}

function advance(glitch: Glitch, walls: ReadonlySet<string>): Glitch {
  const arrived =
    distanceSteps(glitch.at, glitch.route[glitch.stop] as Position) <= 1;
  const stop = arrived ? (glitch.stop + 1) % glitch.route.length : glitch.stop;
  const patrol = glitch.route[stop] as Position;
  const behind = { row: -glitch.heading.row, col: -glitch.heading.col };
  const open = (heading: Position) =>
    !walls.has(
      cellKey(glitch.at.row + heading.row, glitch.at.col + heading.col),
    );
  const forward = HEADINGS.filter(
    (heading) => !sameCell(heading, behind) && open(heading),
  );
  const options = forward.length > 0 ? forward : [behind].filter(open);

  let best: Position | undefined;
  let bestDistance = Infinity;
  for (const heading of options) {
    const cell = {
      row: glitch.at.row + heading.row,
      col: glitch.at.col + heading.col,
    };
    const distance = distanceSquared(cell, patrol);
    if (distance < bestDistance) {
      best = heading;
      bestDistance = distance;
    }
  }
  if (!best) {
    return glitch;
  }
  return {
    ...glitch,
    stop,
    heading: best,
    at: { row: glitch.at.row + best.row, col: glitch.at.col + best.col },
  };
}
