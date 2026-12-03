import { validateLevel } from '../core/level/validate.ts';
import type { WorldFile } from '../core/level/types.ts';

export type FetchJson = (url: string) => Promise<unknown>;

const fetchJson: FetchJson = async (url) => {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Could not load ${url}: ${response.status}`);
  }
  return response.json();
};

export async function loadWorld(
  number: number,
  fetcher: FetchJson = fetchJson,
): Promise<WorldFile> {
  const file = (await fetcher(`./levels/world-${number}.json`)) as WorldFile;
  const problems = file.levels.flatMap(validateLevel);
  if (problems.length > 0) {
    throw new Error(`World ${number} is invalid:\n${problems.join('\n')}`);
  }
  return file;
}
