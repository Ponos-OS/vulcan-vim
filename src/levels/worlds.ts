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
  {
    number: 2,
    name: 'Mercury',
    levels: [
      { id: '2.1', type: 'intro', name: 'Broken Bridge' },
      { id: '2.2', type: 'intro', name: 'The Way Back' },
      { id: '2.3', type: 'practice', name: 'Word Hopping' },
      { id: '2.4', type: 'intro', name: 'Word Ends' },
      { id: '2.5', type: 'puzzle', name: 'Punctuation Craters' },
      { id: '2.6', type: 'review', name: 'Back to the Light' },
      { id: '2.7', type: 'gauntlet', name: 'Crater Dash' },
      { id: '2.8', type: 'boss', name: 'The Splitter' },
    ],
  },
  {
    number: 3,
    name: 'Venus',
    levels: [
      { id: '3.1', type: 'intro', name: 'Edge to Edge' },
      { id: '3.2', type: 'intro', name: 'The Leap' },
      { id: '3.3', type: 'intro', name: 'Short Hop' },
      { id: '3.4', type: 'practice', name: 'Ledge Practice' },
      { id: '3.5', type: 'intro', name: 'Again and Again' },
      { id: '3.6', type: 'puzzle', name: 'The Rope Bridge' },
      { id: '3.7', type: 'review', name: 'Clouds and Cinders' },
      { id: '3.8', type: 'gauntlet', name: 'Cliff Run' },
      { id: '3.9', type: 'boss', name: 'The Fall' },
    ],
  },
];
