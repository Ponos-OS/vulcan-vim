export const BLINK_MS = 530;

function sinceInput(now: number, lastInputAt: number): number {
  return Math.max(now - lastInputAt, 0);
}

export function cursorVisible(now: number, lastInputAt: number): boolean {
  return Math.floor(sinceInput(now, lastInputAt) / BLINK_MS) % 2 === 0;
}

export function msToNextBlinkEdge(now: number, lastInputAt: number): number {
  return BLINK_MS - (sinceInput(now, lastInputAt) % BLINK_MS);
}
