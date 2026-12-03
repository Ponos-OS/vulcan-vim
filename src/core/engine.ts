import { cellKey, clampToLine, lastCol } from './buffer.ts';
import {
  COUNT_DIGITS,
  FIND_COMMANDS,
  MOTIONS,
  REPEAT_FIND_COMMANDS,
} from './commands.ts';
import { findInLine, reverseKind } from './motions/find.ts';
import type { Motion } from './motions/types.ts';
import type {
  EngineEvent,
  EngineState,
  FindKind,
  FindSearch,
  Key,
  Position,
  Rules,
  StepResult,
} from './types.ts';

const MAX_COUNT = 99999;

export interface StateOptions {
  readonly cursor?: Position;
  readonly blocked?: readonly Position[];
}

export function createState(
  lines: readonly string[],
  options: StateOptions = {},
): EngineState {
  const cursor = clampToLine(lines, options.cursor ?? { row: 0, col: 0 });
  return {
    lines,
    cursor,
    wantedCol: cursor.col,
    blocked: new Set(
      (options.blocked ?? []).map(({ row, col }) => cellKey(row, col)),
    ),
    mode: 'normal',
    pending: {},
    lastFind: undefined,
  };
}

export function step(state: EngineState, key: Key, rules: Rules): StepResult {
  if (key === 'Esc') {
    return { state: clearPending(state), events: [] };
  }

  const { awaiting } = state.pending;
  if (awaiting === 'g') {
    return runMotionCommand(state, `g${key}`, rules);
  }
  if (awaiting) {
    return runFind(state, awaiting, key);
  }

  if (isCountDigit(key, state)) {
    return addCountDigit(state, key, rules);
  }
  if (key === 'g') {
    return awaitKey(state, 'g');
  }
  if (isFindCommand(key)) {
    return startFind(state, key, rules);
  }
  if (isRepeatFind(key)) {
    return runRepeatFind(state, key, rules);
  }
  return runMotionCommand(state, key, rules);
}

function clearPending(state: EngineState): EngineState {
  return { ...state, pending: {} };
}

function awaitKey(state: EngineState, awaiting: 'g' | FindKind): StepResult {
  return {
    state: { ...state, pending: { ...state.pending, awaiting } },
    events: [],
  };
}

function reject(state: EngineState, event: EngineEvent): StepResult {
  return { state: clearPending(state), events: [event] };
}

function isCountDigit(key: Key, state: EngineState): boolean {
  if ((COUNT_DIGITS as readonly string[]).includes(key)) {
    return true;
  }
  return key === '0' && state.pending.count !== undefined;
}

function isFindCommand(key: Key): key is FindKind {
  return (FIND_COMMANDS as readonly string[]).includes(key);
}

function isRepeatFind(key: Key): key is ';' | ',' {
  return (REPEAT_FIND_COMMANDS as readonly string[]).includes(key);
}

function addCountDigit(state: EngineState, key: Key, rules: Rules): StepResult {
  if (!rules.allowedKeys.has(key)) {
    return reject(state, { type: 'locked', key });
  }
  const count = Math.min(
    (state.pending.count ?? 0) * 10 + Number(key),
    MAX_COUNT,
  );
  return {
    state: { ...state, pending: { ...state.pending, count } },
    events: [],
  };
}

function startFind(
  state: EngineState,
  key: FindKind,
  rules: Rules,
): StepResult {
  if (!rules.allowedKeys.has(key)) {
    return reject(state, { type: 'locked', key });
  }
  return awaitKey(state, key);
}

function runFind(state: EngineState, kind: FindKind, char: Key): StepResult {
  if (char.length !== 1) {
    return reject(state, { type: 'invalid', key: char });
  }
  const search: FindSearch = { kind, char };
  const count = state.pending.count ?? 1;
  const line = state.lines[state.cursor.row] ?? '';
  const col = findInLine(line, state.cursor.col, search, count, false);
  return finishHorizontal({ ...state, lastFind: search }, col);
}

function runRepeatFind(
  state: EngineState,
  key: ';' | ',',
  rules: Rules,
): StepResult {
  if (!rules.allowedKeys.has(key)) {
    return reject(state, { type: 'locked', key });
  }
  const { lastFind } = state;
  if (!lastFind) {
    return reject(state, { type: 'invalid', key });
  }
  const search: FindSearch =
    key === ';'
      ? lastFind
      : { kind: reverseKind(lastFind.kind), char: lastFind.char };
  const count = state.pending.count ?? 1;
  const line = state.lines[state.cursor.row] ?? '';
  const col = findInLine(line, state.cursor.col, search, count, true);
  return finishHorizontal(state, col);
}

function finishHorizontal(
  state: EngineState,
  col: number | undefined,
): StepResult {
  const target =
    col === undefined ? state.cursor : { row: state.cursor.row, col };
  return applyTarget(state, { run: () => target });
}

function runMotionCommand(
  state: EngineState,
  command: Key,
  rules: Rules,
): StepResult {
  const motion = MOTIONS[command];
  if (!motion) {
    return reject(state, { type: 'invalid', key: command });
  }
  if (!rules.allowedKeys.has(command)) {
    return reject(state, { type: 'locked', key: command });
  }
  return applyTarget(state, motion);
}

function applyTarget(state: EngineState, motion: Motion): StepResult {
  const { lines, cursor, wantedCol } = state;
  const count = state.pending.count ?? 1;
  const intended = clampToLine(
    lines,
    motion.run({ lines, cursor, wantedCol, count }),
  );
  const { reached, hitWall } = stopAtBlocked(
    state,
    intended,
    motion.vertical === true,
  );

  const events: EngineEvent[] = [];
  const moved = reached.row !== cursor.row || reached.col !== cursor.col;
  if (moved) {
    events.push({ type: 'moved', from: cursor, to: reached });
  }
  if (!moved || hitWall) {
    events.push({ type: 'bumped', at: reached });
  }

  const nextWantedCol = nextWanted(motion, wantedCol, reached);
  return {
    state: { ...state, cursor: reached, wantedCol: nextWantedCol, pending: {} },
    events,
  };
}

function nextWanted(
  motion: Motion,
  wantedCol: number,
  reached: Position,
): number {
  if (motion.vertical) {
    return wantedCol;
  }
  return motion.toLineEnd ? Number.POSITIVE_INFINITY : reached.col;
}

function stopAtBlocked(
  state: EngineState,
  target: Position,
  vertical: boolean,
): { reached: Position; hitWall: boolean } {
  if (state.blocked.size === 0) {
    return { reached: target, hitWall: false };
  }
  const path = vertical
    ? verticalPath(state, target)
    : readingPath(state, target);
  let previous = state.cursor;
  for (const cell of path) {
    if (state.blocked.has(cellKey(cell.row, cell.col))) {
      return { reached: previous, hitWall: true };
    }
    previous = cell;
  }
  return { reached: target, hitWall: false };
}

function verticalPath(state: EngineState, target: Position): Position[] {
  const direction = Math.sign(target.row - state.cursor.row);
  const cells: Position[] = [];
  for (
    let row = state.cursor.row + direction;
    direction !== 0;
    row += direction
  ) {
    cells.push({
      row,
      col: Math.min(state.wantedCol, lastCol(state.lines, row)),
    });
    if (row === target.row) {
      break;
    }
  }
  return cells;
}

function readingPath(state: EngineState, target: Position): Position[] {
  const { lines, cursor } = state;
  const forward =
    target.row > cursor.row ||
    (target.row === cursor.row && target.col > cursor.col);
  const cells: Position[] = [];
  let { row, col } = cursor;
  while (row !== target.row || col !== target.col) {
    if (forward && col < lastCol(lines, row)) {
      col++;
    } else if (forward && row < lines.length - 1) {
      row++;
      col = 0;
    } else if (!forward && col > 0) {
      col--;
    } else if (!forward && row > 0) {
      row--;
      col = lastCol(lines, row);
    } else {
      break;
    }
    cells.push({ row, col });
  }
  return cells;
}
