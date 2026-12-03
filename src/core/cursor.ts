export interface Position {
  readonly row: number;
  readonly col: number;
}

export interface Grid {
  readonly rows: number;
  readonly cols: number;
}

export function moveCursor(grid: Grid, from: Position, dRow: number, dCol: number): Position {
  return {
    row: clamp(from.row + dRow, grid.rows - 1),
    col: clamp(from.col + dCol, grid.cols - 1),
  };
}

function clamp(value: number, max: number): number {
  return Math.min(Math.max(value, 0), max);
}
