const SPRITE_URLS = Object.entries(
  import.meta.glob<string>('../assets/npcs/*.svg', {
    eager: true,
    import: 'default',
    query: '?url',
  }),
)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([, url]) => url);

export const NPC_SPRITE_COUNT = SPRITE_URLS.length;

export function spriteIndexFor(name: string): number {
  let hash = 0;
  for (const char of name) {
    hash = (hash * 31 + char.codePointAt(0)!) >>> 0;
  }
  return hash % NPC_SPRITE_COUNT;
}

export function loadNpcSprites(): HTMLImageElement[] {
  return SPRITE_URLS.map((url) => {
    const image = new Image();
    image.src = url;
    return image;
  });
}

export function isReady(
  image: HTMLImageElement | undefined,
): image is HTMLImageElement {
  return image !== undefined && image.complete && image.naturalWidth > 0;
}
