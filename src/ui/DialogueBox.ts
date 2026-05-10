import Phaser from 'phaser';
import { COLORS, FONTS } from '@/config';
import { GameState } from '@/state/GameState';

export interface DialogueBoxOptions {
  width: number;
  height: number;
}

export class DialogueBox extends Phaser.GameObjects.Container {
  private bg: Phaser.GameObjects.Rectangle;
  private speakerLabel: Phaser.GameObjects.Text;
  private text: Phaser.GameObjects.Text;
  private indicator: Phaser.GameObjects.Text;
  private hitZone: Phaser.GameObjects.Rectangle;

  private fullText = '';
  private typeEvent?: Phaser.Time.TimerEvent;
  private isTyping = false;
  private resolveCb?: () => void;

  constructor(scene: Phaser.Scene, x: number, y: number, opts: DialogueBoxOptions) {
    super(scene, x, y);
    const { width, height } = opts;

    this.bg = scene.add.rectangle(0, 0, width, height, 0x0e1424, 0.92)
      .setStrokeStyle(2, COLORS.inkMuted);

    this.speakerLabel = scene.add.text(-width / 2 + 24, -height / 2 + 16, '', {
      fontFamily: FONTS.body,
      fontSize: '16px',
      color: '#ffd166',
      fontStyle: 'bold',
    }).setOrigin(0, 0);

    this.text = scene.add.text(-width / 2 + 24, -height / 2 + 50, '', {
      fontFamily: FONTS.body,
      fontSize: '22px',
      color: '#f5f7ff',
      lineSpacing: 8,
      wordWrap: { width: width - 48, useAdvancedWrap: true },
    }).setOrigin(0, 0);

    this.indicator = scene.add.text(width / 2 - 24, height / 2 - 24, '▼', {
      fontFamily: FONTS.body,
      fontSize: '18px',
      color: '#ffd166',
    }).setOrigin(1, 1).setVisible(false);

    this.hitZone = scene.add.rectangle(0, 0, width, height, 0xffffff, 0)
      .setInteractive({ useHandCursor: true });

    this.add([this.bg, this.speakerLabel, this.text, this.indicator, this.hitZone]);
    this.setSize(width, height);
    this.scene.add.existing(this);

    this.hitZone.on('pointerup', () => this.advance());
  }

  /** Display a line. Resolves when player advances (clicks). */
  say(speaker: string, body: string): Promise<void> {
    return new Promise<void>((resolve) => {
      this.resolveCb = resolve;
      this.speakerLabel.setText(speaker);
      this.fullText = body;
      this.text.setText('');
      this.indicator.setVisible(false);

      if (!GameState.subtitlesOn) {
        // Subtitles off = type effect
        this.isTyping = true;
        let i = 0;
        const tickInterval = 22; // ms per character
        this.typeEvent?.remove(false);
        this.typeEvent = this.scene.time.addEvent({
          delay: tickInterval,
          loop: true,
          callback: () => {
            i++;
            this.text.setText(this.fullText.slice(0, i));
            if (i >= this.fullText.length) {
              this.typeEvent?.remove(false);
              this.isTyping = false;
              this.indicator.setVisible(true);
              this.blinkIndicator();
            }
          },
        });
      } else {
        // Subtitles on = full text immediately for accessibility
        this.text.setText(this.fullText);
        this.isTyping = false;
        this.indicator.setVisible(true);
        this.blinkIndicator();
      }
    });
  }

  private blinkIndicator(): void {
    this.indicator.setAlpha(1);
    this.scene.tweens.add({
      targets: this.indicator,
      alpha: 0.3,
      duration: 600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  private advance(): void {
    if (this.isTyping) {
      // Skip to end
      this.typeEvent?.remove(false);
      this.text.setText(this.fullText);
      this.isTyping = false;
      this.indicator.setVisible(true);
      this.blinkIndicator();
      return;
    }
    this.scene.tweens.killTweensOf(this.indicator);
    this.indicator.setAlpha(1);
    const cb = this.resolveCb;
    this.resolveCb = undefined;
    if (cb) cb();
  }

  hide(): void {
    this.setVisible(false);
  }

  show(): void {
    this.setVisible(true);
  }
}
