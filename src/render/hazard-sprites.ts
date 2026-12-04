import type { HazardSprite, HazardStyle } from '../core/level/types.ts';
import alienSvg from '../assets/alien.svg?raw';

const PLACEHOLDER_BODY = '#ff0000';

const MARKUP: Readonly<Record<HazardSprite, string>> = {
  alien: alienSvg,
};

export function hazardMarkup({ sprite, color }: HazardStyle): string {
  return MARKUP[sprite].replaceAll(PLACEHOLDER_BODY, color);
}

export function hazardSprites(): {
  get(style: HazardStyle): HTMLImageElement;
} {
  const cache = new Map<string, HTMLImageElement>();
  return {
    get(style) {
      const key = `${style.sprite}:${style.color}`;
      const cached = cache.get(key);
      if (cached) {
        return cached;
      }
      const image = new Image();
      image.src = `data:image/svg+xml,${encodeURIComponent(hazardMarkup(style))}`;
      cache.set(key, image);
      return image;
    },
  };
}
