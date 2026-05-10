import Phaser from 'phaser';
import { COLORS, FONTS, GAME_HEIGHT, GAME_WIDTH } from '@/config';
import { GameState } from '@/state/GameState';
import { DialogueBox } from '@/ui/DialogueBox';
import { ChoiceButtons } from '@/ui/ChoiceButtons';
import { Card, CardData } from '@/ui/Card';
import { ProgressBar } from '@/ui/ProgressBar';
import { breathe, fadeIn, fadeOut, makeRain } from '@/utils/animations';
import { playBgm, playSfx, stopBgm } from '@/utils/audio';
import { CHAPTER_INDEX, ChapterScript } from '@/content/index';

const SPEAKER_NAMES: Record<string, string> = {
  ubi: '우비',
  narrator: '',
  student: '나',
  npc: '이웃',
  firefighter: '소방관',
};

const PORTRAIT_KEYS: Record<string, Record<string, string>> = {
  ubi: {
    normal: 'char_umbrella_normal',
    happy: 'char_umbrella_happy',
    pointing: 'char_umbrella_pointing',
    relieved: 'char_umbrella_relieved',
    sad: 'char_umbrella_sad',
  },
  student: {
    normal: 'char_student_normal',
    happy: 'char_student_happy',
    surprised: 'char_student_surprised',
    worried: 'char_student_worried',
    phone: 'char_student_phone',
  },
  firefighter: {
    normal: 'char_firefighter_01',
    pointing: 'char_firefighter_02',
  },
  npc: {
    normal: 'char_npc_thinking',
  },
};

export interface ChapterSceneData {
  chapterIndex: number;
}

export class ChapterScene extends Phaser.Scene {
  private chapterIndex = 0;
  private script!: ChapterScript;

  private bg?: Phaser.GameObjects.Image;
  private bgOverlay?: Phaser.GameObjects.Rectangle;
  private leftPortrait?: Phaser.GameObjects.Image;
  private rightPortrait?: Phaser.GameObjects.Image;
  private dialogueBox!: DialogueBox;
  private choiceButtons!: ChoiceButtons;
  private chapterLabel!: Phaser.GameObjects.Text;
  private progressBar!: ProgressBar;
  private menuButton!: Phaser.GameObjects.Text;

  private rainStop?: () => void;
  private stepIndex = 0;

  constructor() {
    super('Chapter');
  }

  init(data: ChapterSceneData): void {
    this.chapterIndex = data?.chapterIndex ?? 0;
  }

  create(): void {
    if (this.chapterIndex >= CHAPTER_INDEX.length) {
      this.scene.start('Ending');
      return;
    }
    this.script = CHAPTER_INDEX[this.chapterIndex];
    this.cameras.main.setBackgroundColor(COLORS.bg);

    this.bgOverlay = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0).setDepth(50);

    this.dialogueBox = new DialogueBox(this, GAME_WIDTH / 2, GAME_HEIGHT - 130, { width: GAME_WIDTH - 120, height: 200 });
    this.dialogueBox.setDepth(200);
    this.dialogueBox.hide();

    this.choiceButtons = new ChoiceButtons(this, GAME_WIDTH / 2, GAME_HEIGHT / 2);
    this.choiceButtons.setDepth(220);

    this.chapterLabel = this.add.text(28, 24, this.headerText(), {
      fontFamily: FONTS.body,
      fontSize: '16px',
      color: '#c7d1ec',
    }).setDepth(300);

    this.progressBar = new ProgressBar(this, GAME_WIDTH - 160, 32, 220, 8).setDepth(300);

    this.menuButton = this.add.text(GAME_WIDTH - 28, GAME_HEIGHT - 28, '메뉴', {
      fontFamily: FONTS.body,
      fontSize: '14px',
      color: '#c7d1ec',
      backgroundColor: '#1a2540',
      padding: { left: 12, right: 12, top: 8, bottom: 8 },
    }).setOrigin(1, 1).setDepth(300).setInteractive({ useHandCursor: true });
    this.menuButton.on('pointerup', () => {
      playSfx(this, 'sfx_click');
      stopBgm(this, 200);
      this.scene.start('Title');
    });

    this.runScript().catch((e) => {
      console.error('[ChapterScene] script error', e);
    });
  }

  private headerText(): string {
    if (this.script.id === 'intro') return '인트로';
    if (this.script.id.startsWith('chapter')) return `${this.script.title}`;
    return this.script.title;
  }

  private async runScript(): Promise<void> {
    if (this.script.bgm) playBgm(this, this.script.bgm, 700);

    for (let i = 0; i < this.script.steps.length; i++) {
      this.stepIndex = i;
      this.progressBar.set(i, this.script.steps.length, `${i + 1} / ${this.script.steps.length}`);
      const step = this.script.steps[i];
      try {
        await this.runStep(step);
      } catch (e) {
        console.error('[ChapterScene] step error', step, e);
      }
    }
    this.progressBar.set(this.script.steps.length, this.script.steps.length, '완료');

    GameState.completeChapter(this.chapterIndex);

    // Determine next destination
    const nextIndex = this.chapterIndex + 1;
    if (nextIndex < CHAPTER_INDEX.length) {
      playSfx(this, 'sfx_chapter_clear');
      await this.flashTransition(`${nextIndex < 7 ? `Chapter ${nextIndex} 시작` : '계속'}`);
      this.scene.restart({ chapterIndex: nextIndex });
    } else {
      stopBgm(this, 600);
      this.scene.start('Sandbox');
    }
  }

  private async runStep(step: ScriptStep): Promise<void> {
    switch (step.type) {
      case 'bg':
        await this.setBackground(step.key, step.fade ?? 400);
        return;
      case 'rain':
        if (this.rainStop) this.rainStop();
        if (step.intensity !== 'off') {
          this.rainStop = makeRain(this, step.intensity);
          if (step.intensity === 'heavy') playSfx(this, 'sfx_rain_heavy', 0.6);
          else playSfx(this, 'sfx_rain_light', 0.5);
        } else {
          this.rainStop = undefined;
        }
        return;
      case 'sfx':
        playSfx(this, step.key, step.volume ?? 1);
        return;
      case 'bgm':
        if (step.key === 'stop') stopBgm(this, step.fade ?? 400);
        else playBgm(this, step.key, step.fade ?? 700);
        return;
      case 'wait':
        await new Promise<void>((r) => this.time.delayedCall(step.ms, r));
        return;
      case 'portrait':
        this.setPortrait(step.who, step.emotion ?? 'normal', step.side ?? 'left', step.action ?? 'show');
        return;
      case 'say':
        await this.say(step.who, step.text, step.emotion);
        return;
      case 'choice': {
        this.dialogueBox.hide();
        const id = await this.choiceButtons.ask(step.options.map((o) => ({ id: o.id, label: o.label })), step.width ?? 720);
        const picked = step.options.find((o) => o.id === id)!;
        if (picked.feedback) {
          this.dialogueBox.show();
          await this.say('ubi', picked.feedback, picked.correct ? 'happy' : 'sad');
        }
        if (picked.correct === false && step.retryOnWrong) {
          // retry the same choice block
          await this.runStep(step);
        }
        return;
      }
      case 'minigame': {
        this.dialogueBox.hide();
        await this.runMinigame(step.id);
        this.dialogueBox.show();
        return;
      }
      case 'card': {
        await this.awardCard({
          id: step.id,
          title: step.title,
          body: step.body,
          source: step.source,
          chapter: this.chapterIndex,
        });
        return;
      }
      case 'jumpToTitle':
        stopBgm(this, 300);
        this.scene.start('Title');
        return;
    }
  }

  private async setBackground(key: string, fadeMs: number): Promise<void> {
    if (!this.textures.exists(key)) return;
    const next = this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, key).setDepth(0);
    const scaleFit = Math.max(GAME_WIDTH / next.width, GAME_HEIGHT / next.height);
    next.setScale(scaleFit).setAlpha(0);
    this.tweens.add({ targets: next, alpha: 1, duration: fadeMs });
    if (this.bg) {
      const old = this.bg;
      this.tweens.add({
        targets: old,
        alpha: 0,
        duration: fadeMs,
        onComplete: () => old.destroy(),
      });
    }
    this.bg = next;
    await new Promise<void>((r) => this.time.delayedCall(fadeMs, r));
  }

  private setPortrait(who: string, emotion: string, side: 'left' | 'right', action: 'show' | 'hide'): void {
    const existing = side === 'left' ? this.leftPortrait : this.rightPortrait;
    if (existing) {
      existing.destroy();
      if (side === 'left') this.leftPortrait = undefined;
      else this.rightPortrait = undefined;
    }
    if (action === 'hide') return;
    const key = PORTRAIT_KEYS[who]?.[emotion] ?? PORTRAIT_KEYS[who]?.normal;
    if (!key || !this.textures.exists(key)) return;
    // ~2× the dialogue box height (200px). Bottom-anchored just above the box top
    // so the character peeks above and the lower half is naturally tucked behind.
    const targetH = 380;
    const x = side === 'left' ? 200 : GAME_WIDTH - 200;
    const y = GAME_HEIGHT - 200;
    const img = this.add.image(x, y, key).setDepth(80);
    img.setOrigin(0.5, 1);
    const sourceW = img.width || 1;
    const sourceH = img.height || 1;
    const ratio = sourceW / sourceH;
    img.setDisplaySize(targetH * ratio, targetH);
    if (side === 'right') img.setFlipX(true);
    if (side === 'left') this.leftPortrait = img;
    else this.rightPortrait = img;
    fadeIn(this, img, 260);
    breathe(this, img, 1.015, 2400);
  }

  private async say(who: string, text: string, emotion?: string): Promise<void> {
    if (emotion && PORTRAIT_KEYS[who]) {
      // refresh emotion on existing portrait if same side present
      if (this.leftPortrait?.texture.key.startsWith(`char_${who === 'ubi' ? 'umbrella' : who}`)) {
        this.setPortrait(who, emotion, 'left', 'show');
      } else if (this.rightPortrait?.texture.key.startsWith(`char_${who === 'ubi' ? 'umbrella' : who}`)) {
        this.setPortrait(who, emotion, 'right', 'show');
      }
    }
    this.dialogueBox.show();
    const speaker = SPEAKER_NAMES[who] ?? '';
    await this.dialogueBox.say(speaker, text);
  }

  private async runMinigame(id: string): Promise<void> {
    const sceneKey = id;
    if (!this.scene.get(sceneKey)) {
      console.warn('[ChapterScene] minigame not found:', sceneKey);
      return;
    }
    return new Promise<void>((resolve) => {
      const onMinigameDone = () => {
        this.events.off('minigame:done', onMinigameDone);
        this.scene.resume();
        resolve();
      };
      this.events.on('minigame:done', onMinigameDone);
      this.scene.launch(sceneKey, { parent: 'Chapter' });
      this.scene.pause();
    });
  }

  private async awardCard(data: CardData): Promise<void> {
    GameState.addCard(data);
    playSfx(this, 'sfx_card_get');

    // Hide the dialogue box so its interactive hit zone doesn't compete for clicks.
    this.dialogueBox.hide();

    // Modal backdrop: dims the scene AND captures any stray clicks behind the card
    // (rain particles render at depth 900, so the card and backdrop sit above 900).
    const backdrop = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0)
      .setDepth(950)
      .setInteractive();
    this.tweens.add({ targets: backdrop, fillAlpha: 0.55, duration: 240 });

    const card = new Card(this, GAME_WIDTH / 2, GAME_HEIGHT / 2, data);
    card.setDepth(1000);
    card.popIn();
    card.enableInput();

    // Backdrop click also dismisses (modal pattern)
    backdrop.on('pointerup', () => card.dismiss());

    await card.awaitDismiss();
    backdrop.destroy();
    this.dialogueBox.show();
  }

  private async flashTransition(label: string): Promise<void> {
    const overlay = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0).setDepth(900);
    const text = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2, label, {
      fontFamily: FONTS.display,
      fontSize: '40px',
      color: '#ffd166',
    }).setOrigin(0.5).setAlpha(0).setDepth(901);
    await new Promise<void>((r) => this.tweens.add({ targets: overlay, alpha: 0.95, duration: 350, onComplete: () => r() }));
    await new Promise<void>((r) => this.tweens.add({ targets: text, alpha: 1, duration: 280, onComplete: () => r() }));
    await new Promise<void>((r) => this.time.delayedCall(700, r));
    await new Promise<void>((r) => this.tweens.add({ targets: [overlay, text], alpha: 0, duration: 360, onComplete: () => r() }));
    overlay.destroy();
    text.destroy();
  }

  shutdown(): void {
    if (this.rainStop) this.rainStop();
    this.rainStop = undefined;
  }
}

// ── Step types (script schema) ────────────────────────────────────────────────

export type ScriptStep =
  | { type: 'bg'; key: string; fade?: number }
  | { type: 'rain'; intensity: 'light' | 'heavy' | 'off' }
  | { type: 'sfx'; key: string; volume?: number }
  | { type: 'bgm'; key: string; fade?: number }
  | { type: 'wait'; ms: number }
  | { type: 'portrait'; who: string; emotion?: string; side?: 'left' | 'right'; action?: 'show' | 'hide' }
  | { type: 'say'; who: string; text: string; emotion?: string }
  | {
      type: 'choice';
      width?: number;
      retryOnWrong?: boolean;
      options: Array<{ id: string; label: string; correct?: boolean; feedback?: string }>;
    }
  | { type: 'minigame'; id: string }
  | { type: 'card'; id: string; title: string; body: string; source?: string }
  | { type: 'jumpToTitle' };
