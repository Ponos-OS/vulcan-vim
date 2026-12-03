const MAX_PIXEL_RATIO = 2;

export function backingSize(
  cssPixels: number,
  devicePixelRatio: number,
): number {
  return Math.round(cssPixels * Math.min(devicePixelRatio, MAX_PIXEL_RATIO));
}
