import Phaser from 'phaser';
import { COLORS, FONTS } from '@/config';
import { playSfx } from '@/utils/audio';

export interface CardData {
  id: string;
  title: string;
  body: string;
  source?: string;
  chapter: number;
}

/**
 * Floating card that slides in, can be flipped, then dismissed.
 * Used both at chapter completion and inside the Notebook.
 */
export class Card extends Phaser.GameObjects.Container {
  private bg: Phaser.GameObjects.Rectangle;
  private titleText: Phaser.GameObjects.Text;
  private bodyText: Phaser.GameObjects.Text;
  private sourceText: Phaser.GameObjects.Text;
  private hint: Phaser.GameObjects.Text;
  private starIcon?: Phaser.GameObjects.Image;
  private flipped = false;

  constructor(scene: Phaser.Scene, x: number, y: number, data: CardData, w = 540, h = 320) {
    super(scene, x, y);
    this.bg = scene.add.rectangle(0, 0, w, h, 0x10172a, 1)
      .setStrokeStyle(3, COLORS.accent);

    if (scene.textures.exists('ui_star')) {
      this.starIcon = scene.add.image(-w / 2 + 36, -h / 2 + 36, 'ui_star').setScale(0.4);
    }

    this.titleText = scene.add.text(0, -h / 2 + 56, data.title, {
      fontFamily: FONTS.display,
      fontSize: '28px',
      color: '#ffd166',
      fontStyle: 'bold',
      wordWrap: { width: w - 64 },
      align: 'center',
    }).setOrigin(0.5, 0);

    this.bodyText = scene.add.text(0, 16, data.body, {
      fontFamily: FONTS.body,
      fontSize: '18px',
      color: '#f5f7ff',
      lineSpacing: 6,
      wordWrap: { width: w - 64 },
      align: 'center',
    }).setOrigin(0.5, 0.5);

    this.sourceText = scene.add.text(0, h / 2 - 56, data.source ? `출처: ${data.source}` : '', {
      fontFamily: FONTS.body,
      fontSize: '12px',
      color: '#8aa0d0',
      wordWrap: { width: w - 64 },
      align: 'center',
    }).setOrigin(0.5, 0).setVisible(false);

    this.hint = scene.add.text(0, h / 2 - 22, '클릭하여 닫기 · 길게 누르면 출처 보기', {
      fontFamily: FONTS.body,
      fontSize: '12px',
      color: '#8aa0d0',
    }).setOrigin(0.5, 0.5);

    const items: Phaser.GameObjects.GameObject[] = [this.bg, this.titleText, this.bodyText, this.sourceText, this.hint];
    if (this.starIcon) items.unshift(this.starIcon);
    this.add(items);
    this.setSize(w, h);
    scene.add.existing(this);
  }

  enableInput(): void {
    this.setInteractive(new Phaser.Geom.Rectangle(-this.width / 2, -this.height / 2, this.width, this.height), Phaser.Geom.Rectangle.Contains);
    let timer: Phaser.Time.TimerEvent | undefined;
    let longPressed = false;
    this.on('pointerdown', () => {
      longPressed = false;
      timer = this.scene.time.delayedCall(450, () => {
        longPressed = true;
        this.flip();
      });
    });
    this.on('pointerup', () => {
      if (timer) timer.remove(false);
      if (!longPressed) this.dismiss();
    });
    this.on('pointerout', () => {
      if (timer) timer.remove(false);
    });
  }

  flip(): void {
    this.flipped = !this.flipped;
    this.bodyText.setVisible(!this.flipped);
    this.sourceText.setVisible(this.flipped);
    this.hint.setText(this.flipped ? '클릭하여 앞면으로' : '클릭하여 닫기 · 길게 누르면 출처 보기');
    playSfx(this.scene, 'sfx_click');
  }

  private dismissResolve?: () => void;
  awaitDismiss(): Promise<void> {
    return new Promise<void>((resolve) => {
      this.dismissResolve = resolve;
    });
  }

  dismiss(): void {
    this.scene.tweens.add({
      targets: this,
      alpha: 0,
      scaleX: 0.9,
      scaleY: 0.9,
      duration: 240,
      onComplete: () => {
        const cb = this.dismissResolve;
        this.destroy();
        if (cb) cb();
      },
    });
  }

  popIn(): void {
    this.setScale(0.6).setAlpha(0);
    this.scene.tweens.add({
      targets: this,
      scaleX: 1,
      scaleY: 1,
      alpha: 1,
      duration: 360,
      ease: 'Back.easeOut',
    });
  }
}
