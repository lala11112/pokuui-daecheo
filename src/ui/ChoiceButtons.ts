import Phaser from 'phaser';
import { COLORS, FONTS } from '@/config';
import { playSfx } from '@/utils/audio';

export interface ChoiceOption {
  id: string;
  label: string;
}

export class ChoiceButtons extends Phaser.GameObjects.Container {
  private buttons: Phaser.GameObjects.Container[] = [];

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y);
    scene.add.existing(this);
  }

  /** Show choices vertically and resolve with picked option's id. */
  ask(options: ChoiceOption[], width = 720): Promise<string> {
    return new Promise<string>((resolve) => {
      this.clear();
      const h = 56;
      const gap = 12;
      const total = options.length * h + (options.length - 1) * gap;
      const startY = -total / 2 + h / 2;

      options.forEach((opt, i) => {
        const y = startY + i * (h + gap);
        const bg = this.scene.add.rectangle(0, y, width, h, COLORS.panel, 0.95)
          .setStrokeStyle(2, COLORS.inkMuted);
        const txt = this.scene.add.text(0, y, opt.label, {
          fontFamily: FONTS.body,
          fontSize: '20px',
          color: '#f5f7ff',
          wordWrap: { width: width - 32 },
          align: 'center',
        }).setOrigin(0.5);
        const c = this.scene.add.container(0, 0, [bg, txt]).setSize(width, h);
        c.setInteractive(new Phaser.Geom.Rectangle(-width / 2, y - h / 2, width, h), Phaser.Geom.Rectangle.Contains);
        c.on('pointerover', () => bg.setStrokeStyle(2, COLORS.accent).setFillStyle(COLORS.panelLight, 1));
        c.on('pointerout', () => bg.setStrokeStyle(2, COLORS.inkMuted).setFillStyle(COLORS.panel, 0.95));
        c.on('pointerup', () => {
          playSfx(this.scene, 'sfx_select');
          this.clear();
          resolve(opt.id);
        });
        this.add(c);
        this.buttons.push(c);
      });
    });
  }

  clear(): void {
    for (const b of this.buttons) b.destroy();
    this.buttons = [];
  }
}
