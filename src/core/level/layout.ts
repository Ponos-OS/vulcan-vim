import type { Position } from '../types.ts';
import type { LevelData, LevelLayout, Room } from './types.ts';

export const MARKER = {
  empty: ' ',
  wall: '#',
  start: '@',
  goal: '*',
  coin: 'o',
  glitch: '!',
} as const;

const NPC_LETTER = /^[A-Z]$/;

export function isNpcMarker(char: string): boolean {
  return NPC_LETTER.test(char);
}

export function roomsOf(
  level: Pick<LevelData, 'text' | 'markers' | 'rooms'>,
): Room[] {
  return [{ text: level.text, markers: level.markers }, ...(level.rooms ?? [])];
}

export function parseLayout({
  markers,
}: Pick<LevelData, 'markers'>): LevelLayout {
  const walls: Position[] = [];
  const coins: Position[] = [];
  const npcs = new Map<string, Position>();
  let start: Position = { row: 0, col: 0 };
  let goal: Position | undefined;
  const glitches: Position[] = [];

  markers.forEach((line, row) => {
    [...line].forEach((char, col) => {
      const at = { row, col };
      if (char === MARKER.wall) {
        walls.push(at);
      } else if (char === MARKER.coin) {
        coins.push(at);
      } else if (char === MARKER.start) {
        start = at;
      } else if (char === MARKER.goal) {
        goal = at;
      } else if (char === MARKER.glitch) {
        glitches.push(at);
      } else if (isNpcMarker(char)) {
        npcs.set(char, at);
      }
    });
  });

  return { start, walls, goal, glitches, coins, npcs };
}
