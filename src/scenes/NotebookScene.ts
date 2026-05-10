import Phaser from 'phaser';
import { COLORS, FONTS, GAME_HEIGHT, GAME_WIDTH } from '@/config';
import { GameState } from '@/state/GameState';
import { Card } from '@/ui/Card';
import { playSfx } from '@/utils/audio';

interface NotebookData { from?: string; }

export class NotebookScene extends Phaser.Scene {
  private from = 'Title';
  private cards: Card[] = [];

  constructor() {
    super('Notebook');
  }

  init(data: NotebookData): void {
    this.from = data?.from ?? 'Title';
    this.cards = [];
  }

  create(): void {
    this.cameras.main.setBackgroundColor(0x0e1424);

    this.add.text(GAME_WIDTH / 2, 50, '수첩 — 우비의 카드', {
      fontFamily: FONTS.display, fontSize: '34px', color: '#ffd166', fontStyle: 'bold',
    }).setOrigin(0.5);
    this.add.text(GAME_WIDTH / 2, 88, '클릭하여 닫고, 길게 눌러 출처를 확인하세요.', {
      fontFamily: FONTS.body, fontSize: '13px', color: '#8aa0d0',
    }).setOrigin(0.5);

    const cards = [...GameState.cards].sort((a, b) => a.chapter - b.chapter);
    if (cards.length === 0) {
      this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2, '아직 모은 카드가 없어요.\n게임을 시작해 카드를 모아보세요.', {
        fontFamily: FONTS.body, fontSize: '18px', color: '#c7d1ec', align: 'center',
      }).setOrigin(0.5);
    } else {
      // Lay out card thumbnails in a row
      const cardW = 220, cardH = 130, gap = 16;
      const cols = 3;
      const rows = Math.ceil(cards.length / cols);
      const totalW = cols * cardW + (cols - 1) * gap;
      const totalH = rows * cardH + (rows - 1) * gap;
      const startX = (GAME_WIDTH - totalW) / 2 + cardW / 2;
      const startY = (GAME_HEIGHT - totalH) / 2 + cardH / 2;

      cards.forEach((c, i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const x = startX + col * (cardW + gap);
        const y = startY + row * (cardH + gap);

        const bg = this.add.rectangle(x, y, cardW, cardH, 0x10172a)
          .setStrokeStyle(2, COLORS.accent);
        const t = this.add.text(x, y - cardH / 2 + 16, `Ch.${c.chapter}`, {
          fontFamily: FONTS.body, fontSize: '11px', color: '#8aa0d0',
        }).setOrigin(0.5, 0);
        const titl = this.add.text(x, y - 12, c.title, {
          fontFamily: FONTS.body, fontSize: '15px', color: '#ffd166', fontStyle: 'bold',
          wordWrap: { width: cardW - 24 }, align: 'center',
        }).setOrigin(0.5, 0.5);
        const body = this.add.text(x, y + cardH / 2 - 14, '클릭하여 자세히', {
          fontFamily: FONTS.body, fontSize: '11px', color: '#c7d1ec',
        }).setOrigin(0.5, 1);

        bg.setInteractive({ useHandCursor: true });
        bg.on('pointerover', () => bg.setStrokeStyle(3, COLORS.accent));
        bg.on('pointerout', () => bg.setStrokeStyle(2, COLORS.accent));
        bg.on('pointerup', () => this.openCard(c));
        void t; void titl; void body;
      });
    }

    const back = this.add.text(28, GAME_HEIGHT - 24, '← 뒤로', {
      fontFamily: FONTS.body, fontSize: '15px', color: '#c7d1ec', backgroundColor: '#1a2540',
      padding: { left: 12, right: 12, top: 8, bottom: 8 },
    }).setOrigin(0, 1).setInteractive({ useHandCursor: true });
    back.on('pointerup', () => {
      playSfx(this, 'sfx_click');
      this.scene.start(this.from);
    });
  }

  private openCard(data: { id: string; title: string; body: string; source?: string; chapter: number }): void {
    const card = new Card(this, GAME_WIDTH / 2, GAME_HEIGHT / 2, data, 580, 340);
    card.setDepth(500);
    card.popIn();
    card.enableInput();
    void card.awaitDismiss();
  }
}
