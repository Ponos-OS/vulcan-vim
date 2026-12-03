import { GOAL_RULES } from './goals/index.ts';
import { isNpcMarker, MARKER, parseLayout } from './layout.ts';
import { parseKeys } from './keys.ts';
import { parseLevelId } from './level-id.ts';
import type { LevelData } from './types.ts';

const KNOWN_MARKERS = new Set<string>(Object.values(MARKER));

export function validateLevel(level: LevelData): string[] {
  return [
    ...validateShape(level),
    ...validateMarkers(level),
    ...validatePar(level),
  ].map((problem) => `${level.id}: ${problem}`);
}

function validateShape({ id, text, markers }: LevelData): string[] {
  const problems: string[] = [];
  if (!parseLevelId(id)) problems.push('id must look like "world.level"');
  if (text.length === 0) problems.push('text is empty');
  if (text.length !== markers.length)
    problems.push('text and markers have different row counts');
  text.forEach((line, row) => {
    if (markers[row] !== undefined && markers[row]?.length !== line.length) {
      problems.push(`row ${row} of text and markers differ in length`);
    }
  });
  return problems;
}

function validateMarkers(level: LevelData): string[] {
  const problems: string[] = [];
  const chars = level.markers.flatMap((line) => [...line]);
  const unknown = new Set(
    chars.filter((c) => !KNOWN_MARKERS.has(c) && !isNpcMarker(c)),
  );
  for (const char of unknown) problems.push(`unknown marker "${char}"`);

  const starts = chars.filter((c) => c === MARKER.start).length;
  if (starts !== 1) problems.push(`needs exactly one "@", found ${starts}`);

  const legend = level.legend ?? {};
  const used = new Set(chars.filter(isNpcMarker));
  for (const letter of used)
    if (!legend[letter]) problems.push(`NPC "${letter}" has no legend`);
  for (const letter of Object.keys(legend)) {
    if (!used.has(letter))
      problems.push(`legend "${letter}" is not on the map`);
  }

  const rule = GOAL_RULES[level.goal.kind];
  if (!rule) return [...problems, `unknown goal kind "${level.goal.kind}"`];
  return [...problems, ...rule.validate(parseLayout(level))];
}

function validatePar({ par }: LevelData): string[] {
  try {
    return parseKeys(par).length > 0 ? [] : ['par is empty'];
  } catch (error) {
    return [`par is invalid: ${(error as Error).message}`];
  }
}
