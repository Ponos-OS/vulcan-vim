import { isBackdropName } from '../render/backdrop.ts';
import { validateLevel } from '../core/level/validate.ts';
import { parseLevelId } from '../core/level/level-id.ts';
import type { WorldFile } from '../core/level/types.ts';

export type FetchJson = (url: string) => Promise<unknown | undefined>;

const fetchJson: FetchJson = async (url) => {
  const response = await fetch(url);
  const isJson = response.headers.get('content-type')?.includes('json');
  if (response.status === 404 || (response.ok && !isJson)) {
    return undefined;
  }
  if (!response.ok) {
    throw new Error(`Could not load ${url}: ${response.status}`);
  }
  return response.json();
};

export function validateWorld(file: WorldFile, number: number): string[] {
  const problems = [
    ...(file.worldNumber === number
      ? []
      : [`worldNumber is ${file.worldNumber}, expected ${number}`]),
    ...(file.name?.trim() ? [] : ['needs a name']),
    ...(isBackdropName(file.backdrop)
      ? []
      : [`unknown backdrop "${file.backdrop}"`]),
    ...file.levels
      .filter((level) => parseLevelId(level.id)?.world !== number)
      .map((level) => `level ${level.id} does not belong to world ${number}`),
    ...file.levels.flatMap(validateLevel),
  ];
  return problems;
}

export async function loadWorlds(
  fetcher: FetchJson = fetchJson,
): Promise<WorldFile[]> {
  const worlds: WorldFile[] = [];
  for (let number = 1; ; number++) {
    const file = (await fetcher(`./levels/world-${number}.json`)) as
      | WorldFile
      | undefined;
    if (!file) {
      break;
    }
    const problems = validateWorld(file, number);
    if (problems.length > 0) {
      throw new Error(`World ${number} is invalid:\n${problems.join('\n')}`);
    }
    worlds.push({
      ...file,
      levels: file.levels.map((level) => ({
        ...level,
        backdrop: file.backdrop,
      })),
    });
  }
  if (worlds.length === 0) {
    throw new Error('No levels found');
  }
  return worlds;
}
