import Phaser from 'phaser';
import { COLORS, FONTS, GAME_HEIGHT, GAME_WIDTH } from '@/config';
import { GameState } from '@/state/GameState';
import { breathe } from '@/utils/animations';
import { playBgm, playSfx } from '@/utils/audio';

export class EndingScene extends Phaser.Scene {
  constructor() {
    super('Ending');
  }

  create(): void {
    this.cameras.main.setBackgroundColor(0x0e1424);
    playBgm(this, 'bgm_ending', 800);

    this.add.text(GAME_WIDTH / 2, 60, '잘 해냈어.', {
      fontFamily: FONTS.display, fontSize: '44px', color: '#ffd166', fontStyle: 'bold',
    }).setOrigin(0.5);
    this.add.text(GAME_WIDTH / 2, 110, '이제 너는 6장의 행동 카드를 가진 사람이야.', {
      fontFamily: FONTS.body, fontSize: '18px', color: '#c7d1ec',
    }).setOrigin(0.5);

    if (this.textures.exists('char_umbrella_relieved')) {
      const ubi = this.add.image(GAME_WIDTH / 2, 220, 'char_umbrella_relieved');
      const targetH = 140;
      const ratio = (ubi.width || 1) / (ubi.height || 1);
      ubi.setDisplaySize(targetH * ratio, targetH);
      breathe(this, ubi, 1.02, 2400);
    }

    // Card row
    const cards = [...GameState.cards].sort((a, b) => a.chapter - b.chapter);
    const cardW = 160, cardH = 110, gap = 14;
    const total = cards.length * cardW + (cards.length - 1) * gap;
    const startX = (GAME_WIDTH - total) / 2 + cardW / 2;
    const y = 400;
    cards.forEach((c, i) => {
      const x = startX + i * (cardW + gap);
      this.add.rectangle(x, y, cardW, cardH, 0x10172a).setStrokeStyle(2, COLORS.accent);
      this.add.text(x, y - cardH / 2 + 10, `Ch.${c.chapter}`, {
        fontFamily: FONTS.body, fontSize: '11px', color: '#8aa0d0',
      }).setOrigin(0.5, 0);
      this.add.text(x, y, c.title, {
        fontFamily: FONTS.body, fontSize: '13px', color: '#ffd166', fontStyle: 'bold',
        wordWrap: { width: cardW - 16 }, align: 'center',
      }).setOrigin(0.5);
    });

    // Quote
    this.add.text(GAME_WIDTH / 2, 520, '한 명이 알면 한 명이 살고, 가족이 알면 가족이 산다.', {
      fontFamily: FONTS.body, fontSize: '16px', color: '#f5f7ff', fontStyle: 'italic',
    }).setOrigin(0.5);

    // Buttons
    this.makeButton(GAME_WIDTH / 2 - 360, GAME_HEIGHT - 90, 220, 50, '🔗 친구에게 공유', () => this.share());
    this.makeButton(GAME_WIDTH / 2 - 110, GAME_HEIGHT - 90, 220, 50, '📋 안전신문고', () => this.openExternal('https://www.safetyreport.go.kr'), 0x40455c, '#f5f7ff');
    this.makeButton(GAME_WIDTH / 2 + 140, GAME_HEIGHT - 90, 220, 50, '🌐 국민재난안전포털', () => this.openExternal('https://www.safekorea.go.kr'), 0x40455c, '#f5f7ff');

    // Title button
    this.makeButton(GAME_WIDTH / 2, GAME_HEIGHT - 30, 200, 36, '메뉴로 돌아가기', () => this.scene.start('Title'), 0x40455c, '#f5f7ff', 14);

    // Toast container
    this.add.container(GAME_WIDTH / 2, 600, []).setName('toast');
  }

  private async share(): Promise<void> {
    const text = '폭우의 대처 — 폭우 시 대처법을 인터랙티브로 배우는 교육 게임. 너도 해봐.';
    const url = location.href.split('#')[0];
    try {
      if ((navigator as any).share) {
        await (navigator as any).share({ title: '폭우의 대처', text, url });
        this.toast('공유했어요');
        return;
      }
    } catch { /* user canceled */ }
    try {
      await navigator.clipboard.writeText(`${text}\n${url}`);
      this.toast('링크가 클립보드에 복사됐어요');
    } catch {
      this.toast(`복사가 안 돼요. 직접 복사해주세요: ${url}`);
    }
    playSfx(this, 'sfx_click');
  }

  private openExternal(url: string): void {
    playSfx(this, 'sfx_click');
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  private toast(msg: string): void {
    const t = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT - 160, msg, {
      fontFamily: FONTS.body, fontSize: '14px', color: '#1a2540', backgroundColor: '#ffd166', fontStyle: 'bold',
      padding: { left: 14, right: 14, top: 8, bottom: 8 },
    }).setOrigin(0.5).setAlpha(0);
    this.tweens.add({ targets: t, alpha: 1, duration: 200 });
    this.time.delayedCall(2000, () => this.tweens.add({ targets: t, alpha: 0, duration: 400, onComplete: () => t.destroy() }));
  }

  private makeButton(x: number, y: number, w: number, h: number, label: string, onClick: () => void, fill: number = COLORS.accent, color = '#1a2540', size = 17): Phaser.GameObjects.Container {
    const bg = this.add.rectangle(0, 0, w, h, fill).setStrokeStyle(2, fill === COLORS.accent ? COLORS.accentDeep : COLORS.inkMuted);
    const text = this.add.text(0, 0, label, {
      fontFamily: FONTS.body, fontSize: `${size}px`, color, fontStyle: 'bold',
    }).setOrigin(0.5);
    const c = this.add.container(x, y, [bg, text]).setSize(w, h);
    c.setInteractive(new Phaser.Geom.Rectangle(-w / 2, -h / 2, w, h), Phaser.Geom.Rectangle.Contains);
    c.on('pointerover', () => { bg.setScale(1.03); text.setScale(1.03); });
    c.on('pointerout', () => { bg.setScale(1); text.setScale(1); });
    c.on('pointerup', () => onClick());
    return c;
  }
}
