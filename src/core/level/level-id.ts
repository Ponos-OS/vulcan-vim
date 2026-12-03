export interface LevelId {
  readonly world: number;
  readonly level: number;
}

export function formatLevelId({ world, level }: LevelId): string {
  return `${world}.${level}`;
}

export function parseLevelId(text: string): LevelId | undefined {
  const match = /^(\d+)\.(\d+)$/.exec(text);
  if (!match) {
    return undefined;
  }
  return { world: Number(match[1]), level: Number(match[2]) };
}
