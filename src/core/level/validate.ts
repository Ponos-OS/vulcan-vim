import { GOAL_RULES } from './goals/index.ts';
import { isNpcMarker, MARKER, parseLayout, roomsOf } from './layout.ts';
import { parseKeys } from './keys.ts';
import { parseLevelId } from './level-id.ts';
import { LEVEL_TYPES, type LevelData, type Room } from './types.ts';

const KNOWN_MARKERS = new Set<string>(Object.values(MARKER));

export function validateLevel(level: LevelData): string[] {
  const rooms = roomsOf(level);
  return [
    ...validateId(level),
    ...validateLabel(level),
    ...validateSequenceRooms(level),
    ...rooms.flatMap((room, index) =>
      validateRoom(level, room).map((problem) =>
        rooms.length > 1 ? `room ${index + 1}: ${problem}` : problem,
      ),
    ),
    ...validateLegend(level, rooms),
    ...validatePar(level),
  ].map((problem) => `${level.id}: ${problem}`);
}

function validateSequenceRooms({ goal, rooms }: LevelData): string[] {
  return goal.kind === 'sequence' && (rooms?.length ?? 0) > 0
    ? ['sequence cannot be combined with rooms']
    : [];
}

function validateId({ id }: LevelData): string[] {
  return parseLevelId(id) ? [] : ['id must look like "world.level"'];
}

function validateLabel({ name, type }: LevelData): string[] {
  return [
    ...(name?.trim() ? [] : ['needs a name']),
    ...(LEVEL_TYPES.includes(type) ? [] : [`unknown type "${type}"`]),
  ];
}

function validateRoom(level: LevelData, { text, markers }: Room): string[] {
  const problems: string[] = [];
  if (text.length === 0) {
    problems.push('text is empty');
  }
  if (text.length !== markers.length) {
    problems.push('text and markers have different row counts');
  }
  text.forEach((line, row) => {
    if (markers[row] !== undefined && markers[row]?.length !== line.length) {
      problems.push(`row ${row} of text and markers differ in length`);
    }
  });

  const chars = markers.flatMap((line) => [...line]);
  const unknown = new Set(
    chars.filter((c) => !KNOWN_MARKERS.has(c) && !isNpcMarker(c)),
  );
  for (const char of unknown) {
    problems.push(`unknown marker "${char}"`);
  }

  const starts = chars.filter((c) => c === MARKER.start).length;
  if (starts !== 1) {
    problems.push(`needs exactly one "@", found ${starts}`);
  }

  const rule = GOAL_RULES[level.goal.kind];
  if (!rule) {
    return [...problems, `unknown goal kind "${level.goal.kind}"`];
  }
  return [
    ...problems,
    ...rule.validate(parseLayout({ markers }), level.goal, text),
  ];
}

function validateLegend(level: LevelData, rooms: readonly Room[]): string[] {
  const problems: string[] = [];
  const legend = level.legend ?? {};
  const used = new Set(
    rooms
      .flatMap((room) => room.markers.flatMap((line) => [...line]))
      .filter(isNpcMarker),
  );
  for (const letter of used) {
    if (!legend[letter]) {
      problems.push(`NPC "${letter}" has no legend`);
    }
  }
  for (const letter of Object.keys(legend)) {
    if (!used.has(letter)) {
      problems.push(`legend "${letter}" is not on the map`);
    }
  }
  return problems;
}

function validatePar({ par }: LevelData): string[] {
  const keys = parseKeys(par);
  if (!keys.ok) {
    return [`par is invalid: ${keys.error.message}`];
  }
  return keys.value.length > 0 ? [] : ['par is empty'];
}
