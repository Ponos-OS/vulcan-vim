export type LevelType =
  | 'intro'
  | 'practice'
  | 'puzzle'
  | 'review'
  | 'gauntlet'
  | 'boss';

export interface LevelEntry {
  readonly id: string;
  readonly type: LevelType;
  readonly name: string;
}

export interface World {
  readonly number: number;
  readonly name: string;
  readonly levels: readonly LevelEntry[];
}

export const WORLDS: readonly World[] = [
  {
    number: 1,
    name: 'Sun',
    levels: [
      { id: '1.1', type: 'intro', name: 'First Blink' },
      { id: '1.2', type: 'intro', name: 'Down the Page' },
      { id: '1.3', type: 'practice', name: 'Stepping Stones' },
      { id: '1.4', type: 'puzzle', name: 'The Lantern Maze' },
      { id: '1.5', type: 'puzzle', name: 'Narrow Paths' },
      { id: '1.6', type: 'gauntlet', name: 'Blink Run' },
      { id: '1.7', type: 'boss', name: 'The First Glitch' },
    ],
  },
];
