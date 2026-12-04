import { charClass, lineLength } from '../buffer.ts';
import type { Position } from '../types.ts';
import type { Motion, MotionContext } from './types.ts';

const END = -1;

class Walker {
  row: number;
  col: number;

  constructor(
    private readonly lines: readonly string[],
    start: Position,
    private readonly bigWord: boolean,
  ) {
    this.row = start.row;
    this.col = start.col;
  }

  get position(): Position {
    return { row: this.row, col: this.col };
  }

  cls(): 0 | 1 | 2 {
    return charClass(this.lines[this.row]?.[this.col], this.bigWord);
  }

  onEmptyLine(): boolean {
    return this.col === 0 && lineLength(this.lines, this.row) === 0;
  }

  inc(): number {
    const length = lineLength(this.lines, this.row);
    if (this.col < length) {
      this.col++;
      return this.col < length ? 0 : 2;
    }
    if (this.row < this.lines.length - 1) {
      this.row++;
      this.col = 0;
      return 1;
    }
    return END;
  }

  dec(): number {
    if (this.col > 0) {
      this.col--;
      return 0;
    }
    if (this.row > 0) {
      this.row--;
      this.col = lineLength(this.lines, this.row);
      return 1;
    }
    return END;
  }

  skip(wanted: number, forward: boolean): boolean {
    while (this.cls() === wanted) {
      if ((forward ? this.inc() : this.dec()) === END) {
        return true;
      }
    }
    return false;
  }
}

function walk({ lines, cursor }: MotionContext, bigWord: boolean): Walker {
  return new Walker(lines, cursor, bigWord);
}

function forwardWord(context: MotionContext, bigWord: boolean): Position {
  const w = walk(context, bigWord);
  for (let remaining = context.count; remaining > 0; remaining--) {
    const startClass = w.cls();
    const onLastLine = w.row === context.lines.length - 1;
    const stopAtLineEnd = context.forOperator === true && remaining === 1;
    const moved = w.inc();
    if (moved === END || (moved >= 1 && (onLastLine || stopAtLineEnd))) {
      return w.position;
    }
    if (startClass !== 0) {
      while (w.cls() === startClass) {
        const step = w.inc();
        if (step === END || (stopAtLineEnd && step >= 1)) {
          return w.position;
        }
      }
    }
    while (w.cls() === 0) {
      if (w.onEmptyLine()) {
        break;
      }
      const step = w.inc();
      if (step === END || (step >= 1 && onLastLine)) {
        return w.position;
      }
    }
  }
  return w.position;
}

function backwardWord(context: MotionContext, bigWord: boolean): Position {
  const w = walk(context, bigWord);
  for (let remaining = context.count; remaining > 0; remaining--) {
    if (w.dec() === END) {
      return w.position;
    }
    let finished = false;
    while (w.cls() === 0) {
      if (w.onEmptyLine()) {
        finished = true;
        break;
      }
      if (w.dec() === END) {
        return w.position;
      }
    }
    if (finished) {
      continue;
    }
    if (w.skip(w.cls(), false)) {
      return w.position;
    }
    w.inc();
  }
  return w.position;
}

function endOfWord(context: MotionContext, bigWord: boolean): Position {
  const w = walk(context, bigWord);
  for (let remaining = context.count; remaining > 0; remaining--) {
    const startClass = w.cls();
    if (w.inc() === END) {
      return w.position;
    }
    if (w.cls() === startClass && startClass !== 0) {
      if (w.skip(startClass, true)) {
        return w.position;
      }
    } else {
      while (w.cls() === 0) {
        if (w.inc() === END) {
          return w.position;
        }
      }
      if (w.skip(w.cls(), true)) {
        return w.position;
      }
    }
    w.dec();
  }
  return w.position;
}

function backwardEndOfWord(context: MotionContext, bigWord: boolean): Position {
  const w = walk(context, bigWord);
  for (let remaining = context.count; remaining > 0; remaining--) {
    const startClass = w.cls();
    if (w.dec() === END) {
      return w.position;
    }
    if (startClass !== 0) {
      while (w.cls() === startClass) {
        if (w.dec() === END) {
          return w.position;
        }
      }
    }
    while (w.cls() === 0) {
      if (w.onEmptyLine()) {
        break;
      }
      if (w.dec() === END) {
        return w.position;
      }
    }
  }
  return w.position;
}

export const nextWord: Motion = {
  run: (context) => forwardWord(context, false),
};
export const nextBigWord: Motion = {
  run: (context) => forwardWord(context, true),
};
export const previousWord: Motion = {
  run: (context) => backwardWord(context, false),
};
export const previousBigWord: Motion = {
  run: (context) => backwardWord(context, true),
};
export const wordEnd: Motion = { run: (context) => endOfWord(context, false) };
export const bigWordEnd: Motion = {
  run: (context) => endOfWord(context, true),
};
export const previousWordEnd: Motion = {
  run: (context) => backwardEndOfWord(context, false),
};
export const previousBigWordEnd: Motion = {
  run: (context) => backwardEndOfWord(context, true),
};
