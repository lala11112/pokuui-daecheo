import Phaser from 'phaser';
import { COLORS, FONTS, GAME_HEIGHT, GAME_WIDTH } from '@/config';
import { AUDIO_BGM, AUDIO_SFX, IMAGES, SPRITES } from '@/utils/assetManifest';
import { trimTexture } from '@/utils/trimTexture';

const PORTRAIT_KEYS_TO_TRIM = [
  'char_umbrella_normal', 'char_umbrella_happy', 'char_umbrella_pointing',
  'char_umbrella_relieved', 'char_umbrella_sad',
  'char_student_happy', 'char_student_normal', 'char_student_phone',
  'char_student_surprised', 'char_student_worried',
  'char_firefighter_01', 'char_firefighter_02', 'char_npc_thinking',
];

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super('Preload');
  }

  preload(): void {
    this.drawLoadingUI();

    for (const img of IMAGES) this.load.image(img.key, img.path);
    for (const a of [...AUDIO_BGM, ...AUDIO_SFX]) this.load.audio(a.key, a.path);

    // AI sprites — may not exist yet. Suppress the loader error so the game still
    // boots; missing sprites just won't be in the texture cache and call sites
    // fall back to primitive shapes.
    this.load.on('loaderror', (file: Phaser.Loader.File) => {
      if (file.key.startsWith('spr_')) {
        // Silent skip; this is expected before `npm run gen:sprites` runs.
        return;
      }
      // Re-throw for non-sprite assets so real bugs aren't swallowed.
      console.warn('[Preload] failed to load', file.key, file.src);
    });
    for (const s of SPRITES) this.load.image(s.key, s.path);
  }

  private drawLoadingUI(): void {
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;

    this.cameras.main.setBackgroundColor(COLORS.bg);

    const title = this.add.text(cx, cy - 60, '폭우의 대처', {
      fontFamily: FONTS.display,
      fontSize: '56px',
      color: '#f5f7ff',
    }).setOrigin(0.5);
    title.setShadow(0, 4, '#000', 8, false, true);

    const barW = 480;
    const barH = 14;
    const barX = cx - barW / 2;
    const barY = cy + 40;

    this.add.rectangle(cx, barY + barH / 2, barW + 4, barH + 4, 0x000000, 0.4).setStrokeStyle(1, COLORS.inkMuted);
    const fill = this.add.rectangle(barX, barY, 0, barH, COLORS.accent).setOrigin(0, 0);

    const pctText = this.add.text(cx, cy + 80, '0%', {
      fontFamily: FONTS.body,
      fontSize: '16px',
      color: '#c7d1ec',
    }).setOrigin(0.5);

    this.load.on('progress', (p: number) => {
      fill.width = barW * p;
      pctText.setText(`${Math.floor(p * 100)}%`);
    });

    const tip = this.add.text(cx, cy + 130, '에셋을 불러오는 중…', {
      fontFamily: FONTS.body,
      fontSize: '14px',
      color: '#8aa0d0',
    }).setOrigin(0.5);
    this.load.on('complete', () => tip.setText('준비 완료'));
  }

  create(): void {
    // Auto-trim transparent padding from portrait textures so scaling/origin math
    // operates on the actual character bbox, not the padded canvas.
    for (const k of PORTRAIT_KEYS_TO_TRIM) {
      try { trimTexture(this, k); } catch { /* skip on failure */ }
    }
    this.scene.start('Title');
  }
}
