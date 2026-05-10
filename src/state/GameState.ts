import Phaser from 'phaser';
import { STORAGE_KEY } from '@/config';

export interface CardEntry {
  id: string;
  title: string;
  body: string;
  source?: string;
  chapter: number;
}

interface SavedState {
  version: 1;
  unlockedChapter: number;
  completedChapters: number[];
  cards: CardEntry[];
  subtitlesOn: boolean;
  bgmVolume: number;
  sfxVolume: number;
}

const DEFAULT_STATE: SavedState = {
  version: 1,
  unlockedChapter: 0,
  completedChapters: [],
  cards: [],
  subtitlesOn: true,
  bgmVolume: 0.5,
  sfxVolume: 0.7,
};

class GameStateStore {
  private state: SavedState = { ...DEFAULT_STATE };

  load(): void {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as SavedState;
      if (parsed && parsed.version === 1) {
        this.state = { ...DEFAULT_STATE, ...parsed };
      }
    } catch {
      // ignore corrupt storage
    }
  }

  save(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // ignore quota errors
    }
  }

  reset(): void {
    this.state = { ...DEFAULT_STATE };
    this.save();
  }

  get unlockedChapter(): number {
    return this.state.unlockedChapter;
  }

  get completedChapters(): readonly number[] {
    return this.state.completedChapters;
  }

  get cards(): readonly CardEntry[] {
    return this.state.cards;
  }

  get subtitlesOn(): boolean {
    return this.state.subtitlesOn;
  }

  set subtitlesOn(v: boolean) {
    this.state.subtitlesOn = v;
    this.save();
  }

  get bgmVolume(): number {
    return this.state.bgmVolume;
  }

  setBgmVolume(v: number): void {
    this.state.bgmVolume = Phaser.Math.Clamp(v, 0, 1);
    this.save();
  }

  get sfxVolume(): number {
    return this.state.sfxVolume;
  }

  setSfxVolume(v: number): void {
    this.state.sfxVolume = Phaser.Math.Clamp(v, 0, 1);
    this.save();
  }

  hasCompleted(chapter: number): boolean {
    return this.state.completedChapters.includes(chapter);
  }

  completeChapter(chapter: number): void {
    if (!this.state.completedChapters.includes(chapter)) {
      this.state.completedChapters.push(chapter);
    }
    if (chapter + 1 > this.state.unlockedChapter) {
      this.state.unlockedChapter = chapter + 1;
    }
    this.save();
  }

  addCard(card: CardEntry): void {
    if (this.state.cards.some((c) => c.id === card.id)) return;
    this.state.cards.push(card);
    this.save();
  }
}

export const GameState = new GameStateStore();
