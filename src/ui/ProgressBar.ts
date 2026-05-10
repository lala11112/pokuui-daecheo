import Phaser from 'phaser';
import { COLORS, FONTS } from '@/config';

export class ProgressBar extends Phaser.GameObjects.Container {
  private fill: Phaser.GameObjects.Rectangle;
  private label: Phaser.GameObjects.Text;
  private barW: number;

  constructor(scene: Phaser.Scene, x: number, y: number, width = 220, height = 8) {
    super(scene, x, y);
    this.barW = width;
    const back = scene.add.rectangle(0, 0, width + 4, height + 4, 0x000000, 0.4)
      .setStrokeStyle(1, COLORS.inkMuted);
    this.fill = scene.add.rectangle(-width / 2, 0, 0, height, COLORS.accent).setOrigin(0, 0.5);
    this.label = scene.add.text(0, -16, '', {
      fontFamily: FONTS.body,
      fontSize: '11px',
      color: '#c7d1ec',
    }).setOrigin(0.5, 1);
    this.add([back, this.fill, this.label]);
    scene.add.existing(this);
  }

  set(value: number, max: number, label?: string): void {
    const pct = Phaser.Math.Clamp(value / Math.max(1, max), 0, 1);
    this.scene.tweens.add({
      targets: this.fill,
      width: this.barW * pct,
      duration: 240,
      ease: 'Sine.easeOut',
    });
    if (label !== undefined) this.label.setText(label);
  }
}
