export function frameIndex(
  elapsedMs: number,
  frameMs: number,
  frameCount: number,
): number {
  return Math.floor(elapsedMs / frameMs) % frameCount;
}
