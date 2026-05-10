import type { ScriptStep } from '@/scenes/ChapterScene';
import { intro } from './intro';
import { chapter1 } from './chapter1';
import { chapter2 } from './chapter2';
import { chapter3 } from './chapter3';
import { chapter4 } from './chapter4';
import { chapter5 } from './chapter5';
import { chapter6 } from './chapter6';

export interface ChapterScript {
  id: string;
  title: string;
  bgm?: string;
  steps: ScriptStep[];
}

export const CHAPTER_INDEX: ChapterScript[] = [
  intro,
  chapter1,
  chapter2,
  chapter3,
  chapter4,
  chapter5,
  chapter6,
];
