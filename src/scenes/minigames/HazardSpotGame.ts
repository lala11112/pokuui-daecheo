import Phaser from 'phaser';
import { COLORS, FONTS, GAME_HEIGHT, GAME_WIDTH } from '@/config';
import { playSfx } from '@/utils/audio';

interface Sign {
  id: string;
  label: string;
  isHazard: boolean;
  detail: string;
}

const SIGNS: Sign[] = [
  { id: 'crack',  label: '경사면에 균열·갈라짐이 생김',     isHazard: true,
    detail: '흙이 미끄러질 준비가 됐다는 신호. 즉시 산 반대 방향으로.' },
  { id: 'mud',    label: '사면에서 갑자기 흙탕물이 솟음',   isHazard: true,
    detail: '땅 속 물이 위로 올라온다 = 지반이 무너지는 중.' },
  { id: 'tilt',   label: '나무·전봇대가 기울어져 있음',     isHazard: true,
    detail: '지반이 통째로 이동하고 있다는 뜻.' },
  { id: 'spring', label: '평소 흐르던 샘이 갑자기 마름',     isHazard: true,
    detail: '지하수 길이 막혔다 = 다른 길이 생기는 중.' },
  { id: 'rumble', label: '산울림·돌 떨어지는 소리가 들림', isHazard: true,
    detail: '이미 무너지고 있는 소리. 즉시 대피.' },
  { id: 'rain',   label: '빗방울이 평소보다 굵어짐',         isHazard: false,
    detail: '강수량은 위험을 *높이지만*, 산사태의 직접적인 징후는 아니야.' },
  { id: 'fog',    label: '안개가 짙어짐',                     isHazard: false,
    detail: '시야 문제일 뿐, 산사태 징후는 아니야.' },
  { id: 'creek',  label: '시냇물이 평소처럼 잘 흐름',         isHazard: false,
    detail: '평소처럼이면 정상. 징후는 *변화*에 있어.' },
];

const TARGET_HAZARDS = SIGNS.filter((s) => s.isHazard).length;

interface Area { x: number; y: number; w: number; h: number; }
interface SceneData { parent?: string; }

export class HazardSpotGame extends Phaser.Scene {
  private parentScene = 'Chapter';
  private found = new Set<string>();
  private feedbackText!: Phaser.GameObjects.Text;
  private foundList!: Phaser.GameObjects.Text;
  private buttonStates = new Map<string, { bg: Phaser.GameObjects.Rectangle; txt: Phaser.GameObjects.Text; locked: boolean }>();
  private imageArea: Area = { x: 80, y: 110, w: 580, h: 320 };

  constructor() {
    super('HazardSpotGame');
  }

  init(data: SceneData): void {
    this.parentScene = data?.parent ?? 'Chapter';
    this.found.clear();
    this.buttonStates.clear();
  }

  create(): void {
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x0b101e, 0.94).setInteractive();

    this.add.text(GAME_WIDTH / 2, 36, '산사태의 *징후* 5가지를 찾아보세요', {
      fontFamily: FONTS.display, fontSize: '26px', color: '#ffd166', fontStyle: 'bold',
    }).setOrigin(0.5);
    this.add.text(GAME_WIDTH / 2, 70, '아래 8개 중 *진짜 산사태 징후*를 누르면 — 그게 어떤 모습인지 보여줄게요.', {
      fontFamily: FONTS.body, fontSize: '14px', color: '#c7d1ec',
      wordWrap: { width: 1100 }, align: 'center',
    }).setOrigin(0.5);

    // Reference image
    const a = this.imageArea;
    if (this.textures.exists('scene_landslide')) {
      const img = this.add.image(a.x + a.w / 2, a.y + a.h / 2, 'scene_landslide');
      const scale = Math.max(a.w / img.width, a.h / img.height);
      img.setScale(scale);
      const mask = this.make.graphics({});
      mask.fillStyle(0xffffff);
      mask.fillRect(a.x, a.y, a.w, a.h);
      img.setMask(mask.createGeometryMask());
    } else {
      this.add.rectangle(a.x + a.w / 2, a.y + a.h / 2, a.w, a.h, 0x183054);
    }
    this.add.rectangle(a.x + a.w / 2, a.y + a.h / 2, a.w, a.h, 0xffffff, 0).setStrokeStyle(2, COLORS.inkMuted);
    this.add.text(a.x + 12, a.y + 12, '폭우 직후 산기슭', {
      fontFamily: FONTS.body, fontSize: '12px', color: '#c7d1ec', backgroundColor: '#0e1424',
      padding: { left: 8, right: 8, top: 4, bottom: 4 },
    });

    // Found-signs panel (right of image)
    const panelX = 700, panelY = 110, panelW = 500, panelH = 320;
    this.add.rectangle(panelX + panelW / 2, panelY + panelH / 2, panelW, panelH, COLORS.panel, 0.9).setStrokeStyle(2, COLORS.inkMuted);
    this.add.text(panelX + panelW / 2, panelY + 22, `발견한 징후 (0/${TARGET_HAZARDS})`, {
      fontFamily: FONTS.body, fontSize: '14px', color: '#ffd166', fontStyle: 'bold',
    }).setOrigin(0.5).setName('foundHeader');
    this.foundList = this.add.text(panelX + 24, panelY + 56, '아직 없음. 아래에서 골라보세요.', {
      fontFamily: FONTS.body, fontSize: '13px', color: '#c7d1ec', wordWrap: { width: panelW - 48 }, lineSpacing: 6,
    });

    // Buttons grid (bottom)
    const btnAreaY = 460;
    const cols = 2;
    const cellW = 560, cellH = 56, gap = 10;
    const totalW = cols * cellW + (cols - 1) * gap;
    const startX = (GAME_WIDTH - totalW) / 2 + cellW / 2;
    SIGNS.forEach((sign, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = startX + col * (cellW + gap);
      const y = btnAreaY + row * (cellH + gap);
      this.makeSignButton(x, y, cellW, cellH, sign);
    });

    this.feedbackText = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT - 26, '', {
      fontFamily: FONTS.body, fontSize: '13px', color: '#c7d1ec',
      wordWrap: { width: GAME_WIDTH - 120 }, align: 'center',
    }).setOrigin(0.5);
  }

  private makeSignButton(x: number, y: number, w: number, h: number, sign: Sign): void {
    const bg = this.add.rectangle(x, y, w, h, COLORS.panel, 0.95).setStrokeStyle(1, COLORS.inkMuted);
    const txt = this.add.text(x, y, sign.label, {
      fontFamily: FONTS.body, fontSize: '15px', color: '#f5f7ff', wordWrap: { width: w - 32 }, align: 'center',
    }).setOrigin(0.5);
    bg.setInteractive({ useHandCursor: true });
    bg.on('pointerover', () => {
      const state = this.buttonStates.get(sign.id);
      if (state?.locked) return;
      bg.setStrokeStyle(2, COLORS.accent);
    });
    bg.on('pointerout', () => {
      const state = this.buttonStates.get(sign.id);
      if (state?.locked) return;
      bg.setStrokeStyle(1, COLORS.inkMuted);
    });
    bg.on('pointerup', () => this.click(sign));
    this.buttonStates.set(sign.id, { bg, txt, locked: false });
  }

  private click(sign: Sign): void {
    const state = this.buttonStates.get(sign.id);
    if (!state || state.locked) return;
    state.locked = true;

    this.playEffect(sign.id);

    if (sign.isHazard) {
      this.found.add(sign.id);
      state.bg.setFillStyle(0x0d3d2e, 1).setStrokeStyle(2, 0x06d6a0);
      state.txt.setColor('#06d6a0');
      playSfx(this, 'sfx_correct');
      this.feedbackText.setText(`✓ ${sign.label} — ${sign.detail}`).setColor('#06d6a0');
      this.refreshFoundPanel();
      if (this.found.size >= TARGET_HAZARDS) {
        this.time.delayedCall(1700, () => this.finish());
      }
    } else {
      state.bg.setFillStyle(0x3d1421, 1).setStrokeStyle(2, 0xef476f);
      state.txt.setColor('#ef476f');
      playSfx(this, 'sfx_wrong');
      this.feedbackText.setText(`✕ ${sign.label} — ${sign.detail}`).setColor('#ef476f');
    }
  }

  private refreshFoundPanel(): void {
    const header = this.children.getByName('foundHeader') as Phaser.GameObjects.Text | null;
    if (header) header.setText(`발견한 징후 (${this.found.size}/${TARGET_HAZARDS})`);
    if (this.found.size === 0) {
      this.foundList.setText('아직 없음. 아래에서 골라보세요.');
      return;
    }
    const lines = SIGNS.filter((s) => this.found.has(s.id)).map((s) => `✓ ${s.label}`);
    this.foundList.setText(lines.join('\n'));
  }

  // ── Visual effects ──────────────────────────────────────────────────────────

  private playEffect(id: string): void {
    const a = this.imageArea;
    switch (id) {
      case 'crack':  this.fxCrack(a); break;
      case 'mud':    this.fxMud(a); break;
      case 'tilt':   this.fxTilt(a); break;
      case 'spring': this.fxSpring(a); break;
      case 'rumble': this.fxRumble(a); break;
      case 'rain':   this.fxRain(a); break;
      case 'fog':    this.fxFog(a); break;
      case 'creek':  this.fxCreek(a); break;
    }
  }

  /** Helper: spawn a sprite at given position, return null if texture missing. */
  private spawnSprite(key: string, x: number, y: number, displayH: number): Phaser.GameObjects.Image | null {
    if (!this.textures.exists(key)) return null;
    const img = this.add.image(x, y, key).setDepth(50);
    const ratio = (img.width || 1) / (img.height || 1);
    img.setDisplaySize(displayH * ratio, displayH);
    return img;
  }

  /** Brief screen-flash overlay over the reference image area. */
  private flashOverlay(a: Area, color: number, peakAlpha: number, duration: number): void {
    const flash = this.add.rectangle(a.x + a.w / 2, a.y + a.h / 2, a.w, a.h, color, 0).setDepth(60);
    this.tweens.add({
      targets: flash, fillAlpha: peakAlpha, duration: duration / 2, yoyo: true,
      onComplete: () => flash.destroy(),
    });
  }

  /** ── 1. Ground crack — earth splits with horizontal "drawing" reveal + ground shake ── */
  private fxCrack(a: Area): void {
    const cx = a.x + a.w * 0.5;
    const cy = a.y + a.h * 0.62;
    const sprite = this.spawnSprite('spr_fx_ground_crack', cx, cy, a.h * 0.28);
    if (sprite) {
      // Draw the crack horizontally — start scaleX 0, expand to full
      const fullSX = sprite.scaleX, fullSY = sprite.scaleY;
      sprite.setScale(0, fullSY * 0.7).setAlpha(1);
      this.cameras.main.shake(280, 0.004);
      this.tweens.add({
        targets: sprite, scaleX: fullSX, scaleY: fullSY,
        duration: 460, ease: 'Cubic.easeOut',
        onComplete: () => {
          // Quick shudder to convey the ground vibrating
          this.tweens.add({
            targets: sprite, y: { from: cy - 2, to: cy + 2 },
            duration: 70, yoyo: true, repeat: 4,
          });
        },
      });
      this.tweens.add({ targets: sprite, alpha: 0, duration: 380, delay: 1200, onComplete: () => sprite.destroy() });
      return;
    }
    // Fallback: zigzag graphics
    const g = this.add.graphics().setDepth(50);
    g.lineStyle(4, 0xef476f, 1);
    const startX = a.x + 60, endX = a.x + a.w - 60, y0 = a.y + a.h * 0.62;
    g.beginPath(); g.moveTo(startX, y0);
    for (let i = 1; i <= 8; i++) {
      const tx = startX + (i / 8) * (endX - startX);
      g.lineTo(tx, y0 + (i % 2 === 0 ? -14 : 14));
    }
    g.strokePath();
    this.cameras.main.shake(280, 0.004);
    this.tweens.add({ targets: g, alpha: 0, duration: 400, delay: 1100, onComplete: () => g.destroy() });
  }

  /** ── 2. Mud geyser — bursts up, vibrates at peak, collapses ── */
  private fxMud(a: Area): void {
    const cx = a.x + a.w * 0.5;
    const baseY = a.y + a.h - 30;
    const sprite = this.spawnSprite('spr_fx_mud_geyser', cx, baseY, a.h * 0.5);
    if (sprite) {
      sprite.setOrigin(0.5, 1).setAlpha(0);
      const fullSY = sprite.scaleY;
      sprite.scaleY = fullSY * 0.05;
      // Stage 1: erupt
      this.tweens.add({
        targets: sprite, alpha: 1, scaleY: fullSY * 1.05,
        duration: 320, ease: 'Back.easeOut',
        onComplete: () => {
          // Stage 2: settle to full + tiny vibration
          this.tweens.add({ targets: sprite, scaleY: fullSY, duration: 120 });
          this.tweens.add({
            targets: sprite, x: { from: cx - 2, to: cx + 2 },
            duration: 80, yoyo: true, repeat: 5,
          });
        },
      });
      // Side splash droplets
      for (let i = 0; i < 5; i++) {
        const ang = -Math.PI / 2 + (i - 2) * 0.5;
        const dx = cx + Math.cos(ang) * 10;
        const dy = baseY - 20;
        const drop = this.add.circle(dx, dy, 4, 0x8b5a2b, 0.9).setDepth(51);
        this.tweens.add({
          targets: drop,
          x: dx + Math.cos(ang) * 60, y: dy + Math.sin(ang) * 50 + 30,
          alpha: 0, duration: 700, delay: 180 + i * 30, ease: 'Quad.easeIn',
          onComplete: () => drop.destroy(),
        });
      }
      this.tweens.add({ targets: sprite, alpha: 0, duration: 460, delay: 1100, onComplete: () => sprite.destroy() });
      return;
    }
    for (let i = 0; i < 7; i++) {
      const xj = cx + (i - 3) * 18;
      const c = this.add.circle(xj, baseY, 8, 0x8b5a2b, 0.9).setDepth(50);
      this.tweens.add({
        targets: c, y: baseY - 80 - Math.random() * 40, alpha: 0,
        duration: 800, delay: i * 60, ease: 'Quad.easeOut',
        onComplete: () => c.destroy(),
      });
    }
  }

  /** ── 3. Tilted tree — leans, snaps, falls over ── */
  private fxTilt(a: Area): void {
    const x = a.x + a.w * 0.5;
    const baseY = a.y + a.h - 30;
    if (this.textures.exists('spr_fx_tree_tilted')) {
      const tree = this.add.image(x, baseY, 'spr_fx_tree_tilted').setOrigin(0.5, 1).setDepth(50);
      const ratio = (tree.width || 1) / (tree.height || 1);
      const targetH = a.h * 0.55;
      tree.setDisplaySize(targetH * ratio, targetH);
      tree.setAngle(0);
      // Stage 1: lean slowly
      this.tweens.add({
        targets: tree, angle: -22, duration: 700, ease: 'Sine.easeIn',
        onComplete: () => {
          // Stage 2: snap further with a jolt + shake
          this.cameras.main.shake(150, 0.003);
          this.tweens.add({
            targets: tree, angle: -45, duration: 280, ease: 'Cubic.easeIn',
            onComplete: () => {
              this.tweens.add({ targets: tree, alpha: 0, duration: 500, delay: 200, onComplete: () => tree.destroy() });
            },
          });
        },
      });
      // Tiny dust at base when it tips
      this.time.delayedCall(700, () => {
        for (let i = 0; i < 4; i++) {
          const d = this.add.circle(x + (i - 1.5) * 8, baseY, 4, 0xc7a98b, 0.7).setDepth(49);
          this.tweens.add({
            targets: d, x: x + (i - 1.5) * 28, y: baseY - 20, alpha: 0,
            duration: 600, ease: 'Quad.easeOut', onComplete: () => d.destroy(),
          });
        }
      });
      return;
    }
    const c = this.add.container(x, baseY).setDepth(50);
    const trunk = this.add.rectangle(0, -60, 8, 130, 0x6b4423).setOrigin(0.5, 1);
    const leaves = this.add.circle(0, -130, 26, 0x06d6a0, 0.9).setStrokeStyle(2, 0x0d6e3f);
    c.add([trunk, leaves]);
    this.tweens.add({
      targets: c, angle: -45, duration: 1000, ease: 'Cubic.easeIn',
      onComplete: () => this.tweens.add({ targets: c, alpha: 0, duration: 500, delay: 200, onComplete: () => c.destroy() }),
    });
  }

  /** ── 4. Dry spring — water drops appear and shrink to nothing ── */
  private fxSpring(a: Area): void {
    const x = a.x + a.w * 0.5;
    const y = a.y + a.h * 0.55;
    const sprite = this.spawnSprite('spr_fx_dry_spring', x, y, a.h * 0.32);
    if (sprite) {
      sprite.setAlpha(0).setScale(sprite.scaleX * 0.7, sprite.scaleY * 0.7);
      const sx = sprite.scaleX / 0.7, sy = sprite.scaleY / 0.7;
      this.tweens.add({
        targets: sprite, alpha: 1, scaleX: sx, scaleY: sy,
        duration: 360, ease: 'Back.easeOut',
      });
      // 4 blue drops shrink and disappear above the spring (= drying up)
      for (let i = 0; i < 4; i++) {
        const dx = x + (i - 1.5) * 14;
        const dy = y - 30 + Math.random() * 6;
        const drop = this.add.circle(dx, dy, 5, 0x4cc9f0, 0.95).setDepth(51);
        this.tweens.add({
          targets: drop, scale: 0, alpha: 0, y: dy - 12,
          duration: 600, delay: 350 + i * 90, ease: 'Quad.easeIn',
          onComplete: () => drop.destroy(),
        });
      }
      this.tweens.add({ targets: sprite, alpha: 0, duration: 460, delay: 1300, onComplete: () => sprite.destroy() });
      return;
    }
    const drops: Phaser.GameObjects.Arc[] = [];
    for (let i = 0; i < 5; i++) {
      const d = this.add.circle(x + (i - 2) * 14, y, 6, 0x4cc9f0, 0.9).setDepth(50);
      drops.push(d);
    }
    drops.forEach((d, i) => this.tweens.add({
      targets: d, scale: 0, alpha: 0, duration: 700, delay: 250 + i * 140,
      ease: 'Quad.easeIn', onComplete: () => d.destroy(),
    }));
  }

  /** ── 5. Rumble — concentric shockwave rings + camera shake + red flash ── */
  private fxRumble(a: Area): void {
    const cx = a.x + a.w / 2;
    const cy = a.y + a.h / 2;
    this.flashOverlay(a, 0xef476f, 0.25, 380);
    this.cameras.main.shake(550, 0.008);
    if (this.textures.exists('spr_fx_shockwave_ring')) {
      for (let i = 0; i < 3; i++) {
        const ring = this.add.image(cx, cy, 'spr_fx_shockwave_ring').setDepth(50).setAlpha(0.95);
        const baseSize = 60;
        const ratio = (ring.width || 1) / (ring.height || 1);
        ring.setDisplaySize(baseSize * ratio, baseSize);
        const startSX = ring.scaleX, startSY = ring.scaleY;
        ring.setScale(startSX * 0.2, startSY * 0.2);
        this.tweens.add({
          targets: ring, scaleX: startSX * 3.6, scaleY: startSY * 3.6, alpha: 0,
          duration: 1000, delay: i * 200, ease: 'Cubic.easeOut',
          onComplete: () => ring.destroy(),
        });
      }
      return;
    }
    for (let i = 0; i < 3; i++) {
      const ring = this.add.circle(cx, cy, 18, 0xffffff, 0).setStrokeStyle(3, 0xef476f, 0.95).setDepth(50);
      this.tweens.add({
        targets: ring, scale: 4, strokeAlpha: 0,
        duration: 1000, delay: i * 200, ease: 'Cubic.easeOut',
        onComplete: () => ring.destroy(),
      });
    }
  }

  /** ── 6. Heavy rain — sliding band, slight dim overlay ── */
  private fxRain(a: Area): void {
    this.flashOverlay(a, 0x0e1424, 0.18, 1400);
    if (this.textures.exists('spr_fx_heavy_rainfall')) {
      const rain = this.add.image(a.x + a.w / 2, a.y - 10, 'spr_fx_heavy_rainfall').setOrigin(0.5, 0).setDepth(50);
      const ratio = (rain.width || 1) / (rain.height || 1);
      const fitH = a.h * 0.7;
      rain.setDisplaySize(Math.min(fitH * ratio, a.w * 0.7), fitH);
      rain.setAlpha(0);
      this.tweens.add({ targets: rain, alpha: 0.9, duration: 200 });
      this.tweens.add({
        targets: rain, y: a.y + a.h * 0.4,
        duration: 600, repeat: 1, ease: 'Linear',
      });
      this.tweens.add({ targets: rain, alpha: 0, duration: 350, delay: 1300, onComplete: () => rain.destroy() });
      return;
    }
    for (let i = 0; i < 30; i++) {
      const sx = a.x + Math.random() * a.w;
      const sy = a.y + Math.random() * a.h * 0.4 - 30;
      const r = this.add.rectangle(sx, sy, 3, 16, 0x4cc9f0, 0.8).setDepth(50);
      this.tweens.add({
        targets: r, y: sy + 80, alpha: 0,
        duration: 500 + Math.random() * 250, delay: Math.random() * 300,
        onComplete: () => r.destroy(),
      });
    }
  }

  /** ── 7. Fog — soft cloud drifts in, lingers, drifts out ── */
  private fxFog(a: Area): void {
    if (this.textures.exists('spr_fx_fog_cloud')) {
      const startX = a.x + a.w / 2 - 30;
      const fog = this.add.image(startX, a.y + a.h * 0.45, 'spr_fx_fog_cloud').setDepth(50).setAlpha(0);
      const ratio = (fog.width || 1) / (fog.height || 1);
      const fitH = a.h * 0.4;
      fog.setDisplaySize(fitH * ratio, fitH);
      this.tweens.add({ targets: fog, alpha: 0.75, duration: 500 });
      this.tweens.add({
        targets: fog, x: startX + 30, duration: 1300, ease: 'Sine.easeInOut',
      });
      this.tweens.add({ targets: fog, alpha: 0, duration: 460, delay: 1100, onComplete: () => fog.destroy() });
      return;
    }
    const fog = this.add.rectangle(a.x + a.w / 2, a.y + a.h / 2, a.w, a.h, 0xffffff, 0).setDepth(50);
    this.tweens.add({ targets: fog, fillAlpha: 0.55, duration: 700, yoyo: true, hold: 250, onComplete: () => fog.destroy() });
  }

  /** ── 8. Creek — peaceful blue stream slides across ── */
  private fxCreek(a: Area): void {
    if (this.textures.exists('spr_fx_creek_wave')) {
      const startX = a.x - 30;
      const creek = this.add.image(startX, a.y + a.h - 40, 'spr_fx_creek_wave').setOrigin(0, 0.5).setDepth(50).setAlpha(0);
      const ratio = (creek.width || 1) / (creek.height || 1);
      const fitH = 38;
      creek.setDisplaySize(fitH * ratio, fitH);
      this.tweens.add({ targets: creek, alpha: 0.9, duration: 280 });
      this.tweens.add({
        targets: creek, x: startX + 80, duration: 1100, ease: 'Sine.easeInOut',
      });
      // Sparkle dots on top
      for (let i = 0; i < 4; i++) {
        const sx = a.x + 50 + i * 30;
        const sy = a.y + a.h - 50;
        const sp = this.add.circle(sx, sy, 3, 0xffffff, 0).setDepth(51);
        this.tweens.add({
          targets: sp, fillAlpha: 0.9, scale: 1.3,
          duration: 300, delay: 350 + i * 120, yoyo: true,
          onComplete: () => sp.destroy(),
        });
      }
      this.tweens.add({ targets: creek, alpha: 0, duration: 380, delay: 1200, onComplete: () => creek.destroy() });
      return;
    }
    const g = this.add.graphics().setDepth(50);
    g.lineStyle(3, 0x4cc9f0, 0.95);
    const baseY = a.y + a.h - 30;
    g.beginPath();
    g.moveTo(a.x + 20, baseY);
    for (let xx = a.x + 20; xx <= a.x + a.w - 20; xx += 8) {
      const wave = Math.sin((xx - a.x) * 0.06) * 7;
      g.lineTo(xx, baseY + wave);
    }
    g.strokePath();
    g.alpha = 0;
    this.tweens.add({
      targets: g,
      alpha: 1,
      x: { from: -10, to: 0 },
      duration: 600,
      yoyo: true,
      hold: 400,
      onComplete: () => g.destroy(),
    });
  }

  private finish(): void {
    const parent = this.scene.get(this.parentScene);
    parent.events.emit('minigame:done');
    this.scene.stop();
  }
}
