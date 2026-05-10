import Phaser from 'phaser';
import { COLORS, FONTS, GAME_HEIGHT, GAME_WIDTH } from '@/config';
import { GameState } from '@/state/GameState';
import { breathe, makeRain } from '@/utils/animations';
import { playBgm, playSfx } from '@/utils/audio';

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create(): void {
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;

    if (this.textures.exists('bg_school_exterior_rain')) {
      const bg = this.add.image(cx, cy, 'bg_school_exterior_rain');
      const sx = GAME_WIDTH / bg.width;
      const sy = GAME_HEIGHT / bg.height;
      bg.setScale(Math.max(sx, sy)).setAlpha(0.55);
    } else {
      this.add.rectangle(cx, cy, GAME_WIDTH, GAME_HEIGHT, COLORS.bg);
    }
    this.add.rectangle(cx, cy, GAME_WIDTH, GAME_HEIGHT, COLORS.bg, 0.35);

    const stopRain = makeRain(this, 'light');
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => stopRain());

    let ubi: Phaser.GameObjects.Image | null = null;
    if (this.textures.exists('char_umbrella_normal')) {
      ubi = this.add.image(cx - 460, GAME_HEIGHT - 60, 'char_umbrella_normal');
      ubi.setOrigin(0.5, 1);
      const targetH = 110;
      const ratio = (ubi.width || 1) / (ubi.height || 1);
      ubi.setDisplaySize(targetH * ratio, targetH);
    }
    if (ubi) breathe(this, ubi, 1.03, 2400);

    const title = this.add.text(cx + 60, cy - 110, '폭우의 대처', {
      fontFamily: FONTS.display,
      fontSize: '92px',
      color: '#f5f7ff',
    }).setOrigin(0.5).setShadow(0, 6, '#000', 14, true, true);
    void title;

    this.add.text(cx + 60, cy - 40, '폭우 안전 행동요령을 직접 골라보는 인터랙티브 학습', {
      fontFamily: FONTS.body,
      fontSize: '16px',
      color: '#c7d1ec',
    }).setOrigin(0.5);

    const hasProgress = GameState.unlockedChapter > 0 || GameState.completedChapters.length > 0;
    const startLabel = hasProgress ? '이어서 시작' : '처음부터 시작';

    this.makeButton(cx + 60, cy + 50, 320, 64, startLabel, () => {
      playSfx(this, 'sfx_select');
      this.scene.start('Chapter', { chapterIndex: hasProgress ? GameState.unlockedChapter : 0 });
    });

    if (hasProgress) {
      this.makeButton(cx + 60, cy + 130, 320, 52, '처음부터 다시', () => {
        playSfx(this, 'sfx_click');
        GameState.reset();
        this.scene.restart();
      }, COLORS.panel);
    }

    this.makeButton(cx + 60, cy + (hasProgress ? 200 : 130), 320, 52, '수첩 보기', () => {
      playSfx(this, 'sfx_click');
      this.scene.start('Notebook', { from: 'Title' });
    }, COLORS.panel);

    // Subtitles toggle (bottom-right)
    this.makeToggle(GAME_WIDTH - 140, GAME_HEIGHT - 40, '자막', GameState.subtitlesOn, (v) => {
      GameState.subtitlesOn = v;
    });

    // Tag line (bottom-left)
    this.add.text(28, GAME_HEIGHT - 28, '폭우 안전 행동요령 · 행정안전부 국민재난안전포털 기준', {
      fontFamily: FONTS.body,
      fontSize: '12px',
      color: '#8aa0d0',
    }).setOrigin(0, 1);

    playBgm(this, 'bgm_menu', 800);
  }

  private makeButton(
    x: number,
    y: number,
    w: number,
    h: number,
    label: string,
    onClick: () => void,
    fillColor: number = COLORS.accent,
  ): Phaser.GameObjects.Container {
    const isAccent = fillColor === COLORS.accent;
    const bg = this.add.rectangle(0, 0, w, h, fillColor)
      .setStrokeStyle(2, isAccent ? COLORS.accentDeep : COLORS.inkMuted);
    const text = this.add.text(0, 0, label, {
      fontFamily: FONTS.body,
      fontSize: '22px',
      color: isAccent ? '#1a2540' : '#f5f7ff',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    const c = this.add.container(x, y, [bg, text]).setSize(w, h);
    c.setInteractive(new Phaser.Geom.Rectangle(-w / 2, -h / 2, w, h), Phaser.Geom.Rectangle.Contains);
    c.on('pointerover', () => { bg.setScale(1.03); text.setScale(1.03); });
    c.on('pointerout', () => { bg.setScale(1); text.setScale(1); });
    c.on('pointerdown', () => { bg.setScale(0.98); text.setScale(0.98); });
    c.on('pointerup', () => { bg.setScale(1.03); text.setScale(1.03); onClick(); });
    return c;
  }

  private makeToggle(
    x: number, y: number, label: string, initial: boolean, onChange: (v: boolean) => void,
  ): void {
    let value = initial;
    const w = 220, h = 36;
    const bg = this.add.rectangle(x, y, w, h, COLORS.panel, 0.85)
      .setStrokeStyle(1, COLORS.inkMuted);
    const lbl = this.add.text(x - w / 2 + 14, y, label, {
      fontFamily: FONTS.body,
      fontSize: '14px',
      color: '#c7d1ec',
    }).setOrigin(0, 0.5);
    const knob = this.add.text(x + w / 2 - 14, y, value ? 'ON' : 'OFF', {
      fontFamily: FONTS.body,
      fontSize: '14px',
      color: value ? '#06d6a0' : '#ef476f',
      fontStyle: 'bold',
    }).setOrigin(1, 0.5);
    bg.setInteractive({ useHandCursor: true });
    bg.on('pointerup', () => {
      value = !value;
      knob.setText(value ? 'ON' : 'OFF');
      knob.setColor(value ? '#06d6a0' : '#ef476f');
      onChange(value);
      playSfx(this, 'sfx_click');
    });
  }
}
