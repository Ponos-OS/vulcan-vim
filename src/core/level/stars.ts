export function stars(keystrokes: number, par: number): 1 | 2 | 3 {
  if (keystrokes <= par) {
    return 3;
  }
  if (keystrokes <= par * 1.5) {
    return 2;
  }
  return 1;
}
