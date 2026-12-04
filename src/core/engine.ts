import { cellKey, clampToLine, lastCol, lineLength } from './buffer.ts';
import {
  COUNT_DIGITS,
  FIND_COMMANDS,
  INCLUSIVE_MOTIONS,
  MOTIONS,
  REPEAT_FIND_COMMANDS,
} from './commands.ts';
import { firstNonBlankCol, recordChange, redo, undo } from './history.ts';
import { findInLine, reverseKind } from './motions/find.ts';
import type { Motion } from './motions/types.ts';
import {
  charRange,
  deleteRange,
  lineRange,
  touchesBlocked,
  type Deleted,
  type Range,
} from './operators/delete.ts';
import type {
  EngineEvent,
  EngineState,
  FindKind,
  FindSearch,
  Key,
  Pending,
  Position,
  Rules,
  StepResult,
} from './types.ts';

const MAX_COUNT = 99999;
const PLAIN_EDITS: readonly Key[] = ['x', 'u', 'Ctrl-r', '.'];

/** A step result that also reports whether the key press edited the buffer. */
interface Outcome extends StepResult {
  readonly edited?: boolean;
}

/** Optional starting conditions for `createState`. */
export interface StateOptions {
  readonly cursor?: Position;
  /** Cells the cursor cannot cross or delete. */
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
    lastChange: undefined,
    history: { undo: [], redo: [] },
  };
}

export function step(state: EngineState, key: Key, rules: Rules): StepResult {
  const keys = [...(state.pending.keys ?? []), key];
  const { edited, ...result } = dispatch(state, key, rules);
  if (edited) {
    return { ...result, state: { ...result.state, lastChange: keys } };
  }
  if (isPending(result.state.pending)) {
    const pending = { ...result.state.pending, keys };
    return { ...result, state: { ...result.state, pending } };
  }
  return result;
}

function isPending({ count, awaiting, operator }: Pending): boolean {
  return (
    count !== undefined || awaiting !== undefined || operator !== undefined
  );
}

function dispatch(state: EngineState, key: Key, rules: Rules): Outcome {
  if (key === 'Esc') {
    return { state: clearPending(state), events: [] };
  }

  const { awaiting, operator } = state.pending;
  if (awaiting === 'g') {
    return runMotionCommand(state, `g${key}`, rules);
  }
  if (awaiting) {
    return runFind(state, awaiting, key, rules);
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
  if (key === 'd') {
    return operator ? deleteLines(state, rules) : startDelete(state, rules);
  }
  if (PLAIN_EDITS.includes(key)) {
    return operator
      ? reject(state, { type: 'invalid', key })
      : runPlainEdit(state, key, rules);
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

function reject(state: EngineState, event: EngineEvent): Outcome {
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

function runFind(
  state: EngineState,
  kind: FindKind,
  char: Key,
  rules: Rules,
): Outcome {
  if (char.length !== 1) {
    return reject(state, { type: 'invalid', key: char });
  }
  const search: FindSearch = { kind, char };
  const count = findCount(state);
  const line = state.lines[state.cursor.row] ?? '';
  const col = findInLine(line, state.cursor.col, search, count, false);
  return finishHorizontal({ ...state, lastFind: search }, col, search, rules);
}

function findCount(state: EngineState): number {
  return state.pending.operator
    ? (state.pending.operatorCount ?? 1) * (state.pending.count ?? 1)
    : (state.pending.count ?? 1);
}

function runRepeatFind(
  state: EngineState,
  key: ';' | ',',
  rules: Rules,
): Outcome {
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
  const count = findCount(state);
  const line = state.lines[state.cursor.row] ?? '';
  const col = findInLine(line, state.cursor.col, search, count, true);
  return finishHorizontal(state, col, search, rules);
}

function finishHorizontal(
  state: EngineState,
  col: number | undefined,
  { kind }: FindSearch,
  rules: Rules,
): Outcome {
  if (state.pending.operator) {
    if (col === undefined) {
      return reject(state, { type: 'bumped', at: state.cursor });
    }
    const target = { row: state.cursor.row, col };
    const inclusive = kind === 'f' || kind === 't';
    return operateWithMotion(
      state,
      { run: () => target },
      { inclusive },
      rules,
    );
  }
  const target =
    col === undefined ? state.cursor : { row: state.cursor.row, col };
  return applyTarget(state, { run: () => target });
}

function runMotionCommand(
  state: EngineState,
  command: Key,
  rules: Rules,
): Outcome {
  const motion = MOTIONS[command];
  if (!motion) {
    return reject(state, { type: 'invalid', key: command });
  }
  if (!rules.allowedKeys.has(command)) {
    return reject(state, { type: 'locked', key: command });
  }
  if (state.pending.operator) {
    return operateWithMotion(
      state,
      motion,
      {
        inclusive: INCLUSIVE_MOTIONS.has(command),
        failsInPlace: command.startsWith('g'),
      },
      rules,
    );
  }
  return applyTarget(state, motion);
}

function startDelete(state: EngineState, rules: Rules): StepResult {
  if (!rules.allowedKeys.has('d') && !rules.allowedKeys.has('dd')) {
    return reject(state, { type: 'locked', key: 'd' });
  }
  const operatorCount = state.pending.count;
  return {
    state: { ...state, pending: { operator: 'd', operatorCount } },
    events: [],
  };
}

function deleteLines(state: EngineState, rules: Rules): Outcome {
  if (!rules.allowedKeys.has('d') && !rules.allowedKeys.has('dd')) {
    return reject(state, { type: 'locked', key: 'dd' });
  }
  const count = findCount(state);
  const { row } = state.cursor;
  const lastRow = state.lines.length - 1;
  if (count > 1 && row === lastRow) {
    return reject(state, { type: 'bumped', at: state.cursor });
  }
  const last = Math.min(row + count - 1, lastRow);
  return applyDelete(state, lineRange(row, last));
}

function operateWithMotion(
  state: EngineState,
  motion: Motion,
  { inclusive, failsInPlace }: { inclusive: boolean; failsInPlace?: boolean },
  rules: Rules,
): Outcome {
  if (!rules.allowedKeys.has('d')) {
    return reject(state, { type: 'locked', key: 'd' });
  }
  const { lines, cursor, wantedCol } = state;
  const reached = motion.run({
    lines,
    cursor,
    wantedCol,
    count: findCount(state),
    forOperator: true,
  });
  const row = Math.min(Math.max(reached.row, 0), lines.length - 1);
  if (motion.vertical) {
    return applyDelete(
      state,
      row === cursor.row ? undefined : lineRange(cursor.row, row),
    );
  }
  const col = Math.min(Math.max(reached.col, 0), lineLength(lines, row));
  const stayed = row === cursor.row && col === cursor.col;
  if (stayed && failsInPlace) {
    return reject(state, { type: 'bumped', at: cursor });
  }
  return applyDelete(state, charRange(lines, cursor, { row, col }, inclusive));
}

function runPlainEdit(state: EngineState, key: Key, rules: Rules): Outcome {
  if (!rules.allowedKeys.has(key)) {
    return reject(state, { type: 'locked', key });
  }
  if (key === 'x') {
    return deleteChars(state);
  }
  if (key === '.') {
    return repeatChange(state, rules);
  }
  return key === 'u'
    ? travel(state, undo, 'undo')
    : travel(state, redo, 'redo');
}

function deleteChars(state: EngineState): Outcome {
  const { row, col } = state.cursor;
  const to = {
    row,
    col: Math.min(
      col + (state.pending.count ?? 1),
      lineLength(state.lines, row),
    ),
  };
  const range: Range | undefined =
    to.col > col ? { kind: 'chars', from: state.cursor, to } : undefined;
  return applyDelete(state, range);
}

function applyDelete(state: EngineState, range: Range | undefined): Outcome {
  if (!range || touchesBlocked(state.blocked, state.lines, range)) {
    return reject(state, { type: 'bumped', at: state.cursor });
  }
  const deleted = deleteRange(state.lines, state.blocked, range);
  const cursor = clampToLine(deleted.lines, afterDelete(state, range, deleted));
  const next: EngineState = {
    ...state,
    lines: deleted.lines,
    blocked: deleted.blocked,
    cursor,
    wantedCol: cursor.col,
    pending: {},
    history: recordChange(state),
  };
  return {
    state: next,
    events: editEvents(state.cursor, cursor, 'edit'),
    edited: true,
  };
}

function afterDelete(
  state: EngineState,
  range: Range,
  deleted: Deleted,
): Position {
  if (range.kind === 'chars') {
    return deleted.cursor;
  }
  const row = Math.min(deleted.cursor.row, deleted.lines.length - 1);
  return {
    row,
    col: range.toIndent
      ? firstNonBlankCol(deleted.lines, row)
      : state.wantedCol,
  };
}

function travel(
  state: EngineState,
  move: (state: EngineState) => EngineState | undefined,
  by: 'undo' | 'redo',
): Outcome {
  const next = move(state);
  if (!next) {
    return reject(state, { type: 'bumped', at: state.cursor });
  }
  return { state: next, events: editEvents(state.cursor, next.cursor, by) };
}

function repeatChange(state: EngineState, rules: Rules): Outcome {
  if (!state.lastChange) {
    return reject(state, { type: 'invalid', key: '.' });
  }
  let current = clearPending(state);
  const events: EngineEvent[] = [];
  for (const key of state.lastChange) {
    const result = step(current, key, rules);
    current = result.state;
    events.push(...result.events);
  }
  return { state: current, events };
}

function editEvents(
  from: Position,
  to: Position,
  by: 'edit' | 'undo' | 'redo',
): EngineEvent[] {
  const events: EngineEvent[] = [{ type: 'changed', by }];
  if (from.row !== to.row || from.col !== to.col) {
    events.push({ type: 'moved', from, to });
  }
  return events;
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
