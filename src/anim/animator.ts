import { Easing, Group, Tween } from '@tweenjs/tween.js';

export const GLIDE_MS = 70;
export const BUMP_MS = 90;
export const POP_MS = 220;
export const BUMP_DISTANCE = 0.15;

export interface Point {
  x: number;
  y: number;
}

export interface Pop {
  col: number;
  row: number;
  progress: number;
}

export interface Animator {
  readonly cursor: Point;
  readonly bumpOffset: Point;
  readonly pops: readonly Pop[];
  reset(cell: Point): void;
  moveTo(cell: Point, now: number): void;
  bump(direction: Point, now: number): void;
  pop(cell: Point, now: number): void;
  update(now: number): boolean;
}

export function createAnimator(options: { reducedMotion: boolean }): Animator {
  const group = new Group();
  const cursor: Point = { x: 0, y: 0 };
  const bumpState = { progress: 0, dx: 0, dy: 0 };
  let pops: Pop[] = [];
  let glide: Tween<Point> | undefined;
  let bump: Tween<typeof bumpState> | undefined;

  return {
    get cursor() {
      return cursor;
    },
    get bumpOffset() {
      const amount = Math.sin(Math.PI * bumpState.progress) * BUMP_DISTANCE;
      return { x: bumpState.dx * amount, y: bumpState.dy * amount };
    },
    get pops() {
      return pops;
    },
    reset(cell) {
      group.removeAll();
      glide = undefined;
      bump = undefined;
      cursor.x = cell.x;
      cursor.y = cell.y;
      bumpState.progress = 0;
      pops = [];
    },
    moveTo(cell, now) {
      if (options.reducedMotion) {
        cursor.x = cell.x;
        cursor.y = cell.y;
        return;
      }
      if (glide) {
        group.remove(glide);
      }
      glide = new Tween(cursor, group)
        .to({ x: cell.x, y: cell.y }, GLIDE_MS)
        .easing(Easing.Cubic.Out)
        .start(now);
    },
    bump(direction, now) {
      if (options.reducedMotion) {
        return;
      }
      if (bump) {
        group.remove(bump);
      }
      bumpState.dx = direction.x;
      bumpState.dy = direction.y;
      bumpState.progress = 0;
      bump = new Tween(bumpState, group)
        .to({ progress: 1 }, BUMP_MS)
        .start(now);
    },
    pop(cell, now) {
      if (options.reducedMotion) {
        return;
      }
      const ring: Pop = { col: cell.x, row: cell.y, progress: 0 };
      pops = [...pops, ring];
      new Tween(ring, group)
        .to({ progress: 1 }, POP_MS)
        .onComplete(() => {
          pops = pops.filter((candidate) => candidate !== ring);
        })
        .start(now);
    },
    update(now) {
      group.update(now, false);
      return group.getAll().length > 0;
    },
  };
}
