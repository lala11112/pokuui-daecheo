import Phaser from 'phaser';
import { COLORS, FONTS, GAME_HEIGHT, GAME_WIDTH } from '@/config';
import { playSfx } from '@/utils/audio';

interface ForbiddenZone {
  name: string;
  rect: Phaser.Geom.Rectangle;
  /** Hex color of the warning overlay */
  color: number;
}

interface SceneData { parent?: string; }

/**
 * One-stroke drawing minigame ("한붓그리기").
 *
 * Player drags a continuous line from 학교 to 집 across the town map without:
 *   - crossing the 하천 (river) — left strip
 *   - crossing the 지하차도 (underpass) — bottom-center
 *
 * Rules:
 *   - Pointer-down must start at/near 학교 marker.
 *   - Stroke must remain continuous (releasing mid-path = fail/retry).
 *   - Touching any forbidden zone = fail.
 *   - Releasing near 집 marker = success.
 */
export class RouteMapGame extends Phaser.Scene {
  private parentScene = 'Chapter';
  private mapBounds = { x: 60, y: 110, w: 760, h: 460 };

  private startPos = { x: 0, y: 0 };
  private endPos = { x: 0, y: 0 };
  private zones: ForbiddenZone[] = [];

  private isDrawing = false;
  private path: Phaser.Math.Vector2[] = [];
  private pathGraphics!: Phaser.GameObjects.Graphics;
  private feedbackText!: Phaser.GameObjects.Text;
  private startMarker!: Phaser.GameObjects.Container;
  private endMarker!: Phaser.GameObjects.Container;
  /** True once the stroke has been completed at least once. Stops being a fail-state. */
  private successCount = 0;
  /** "다음으로 →" button — only interactive after at least one success. */
  private nextBtn!: Phaser.GameObjects.Container;
  /** Hides while gliding the walker so retry isn't possible mid-animation. */
  private gliding = false;

  constructor() {
    super('RouteMapGame');
  }

  init(data: SceneData): void {
    this.parentScene = data?.parent ?? 'Chapter';
    this.zones = [];
    this.path = [];
    this.isDrawing = false;
    this.successCount = 0;
    this.gliding = false;
  }

  create(): void {
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x0b101e, 0.92).setInteractive();

    this.add.text(GAME_WIDTH / 2, 36, '하굣길 — 학교에서 집까지 *한 번에* 그어보세요', {
      fontFamily: FONTS.display, fontSize: '24px', color: '#ffd166', fontStyle: 'bold',
      wordWrap: { width: GAME_WIDTH - 80 }, align: 'center',
    }).setOrigin(0.5);
    this.add.text(GAME_WIDTH / 2, 70, '🟡 학교에서 시작 → 끊지 않고 드래그 → 🟢 집에서 마침. 빨간 영역(하천·지하차도)은 절대 통과 X.', {
      fontFamily: FONTS.body, fontSize: '13px', color: '#c7d1ec',
      wordWrap: { width: GAME_WIDTH - 100 }, align: 'center',
    }).setOrigin(0.5);

    this.drawMap();
    this.drawForbiddenZones();
    this.drawMarkers();
    this.setupInput();

    this.pathGraphics = this.add.graphics().setDepth(10);

    this.feedbackText = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT - 70, '학교(노란 점) 위에서 마우스를 누르고 드래그를 시작하세요.', {
      fontFamily: FONTS.body, fontSize: '14px', color: '#c7d1ec',
      wordWrap: { width: GAME_WIDTH - 100 }, align: 'center',
    }).setOrigin(0.5);

    // Reset + Next buttons. "다음으로" is dim until the player succeeds at least once.
    this.makeButton(GAME_WIDTH / 2 - 140, GAME_HEIGHT - 30, 220, 38, '↻ 다시 그리기', () => this.resetPath());
    this.nextBtn = this.makeButton(GAME_WIDTH / 2 + 140, GAME_HEIGHT - 30, 220, 38, '다음으로 →', () => {
      if (this.successCount === 0) {
        this.feedbackText.setText('먼저 한 번이라도 집까지 그어 보세요.').setColor('#ffd166');
        return;
      }
      this.finish();
    }, false);
    this.setNextButtonEnabled(false);
  }

  private drawMap(): void {
    const m = this.mapBounds;
    if (this.textures.exists('bg_town_map')) {
      const img = this.add.image(m.x + m.w / 2, m.y + m.h / 2, 'bg_town_map').setDepth(0);
      const scale = Math.max(m.w / img.width, m.h / img.height);
      img.setScale(scale).setAlpha(0.85);
      const mask = this.make.graphics({});
      mask.fillStyle(0xffffff);
      mask.fillRect(m.x, m.y, m.w, m.h);
      img.setMask(mask.createGeometryMask());
    } else {
      this.add.rectangle(m.x + m.w / 2, m.y + m.h / 2, m.w, m.h, 0x183054).setDepth(0);
    }
    this.add.rectangle(m.x + m.w / 2, m.y + m.h / 2, m.w, m.h, 0xffffff, 0)
      .setStrokeStyle(2, COLORS.inkMuted).setDepth(1);
  }

  private drawForbiddenZones(): void {
    const m = this.mapBounds;
    // River strip — left side of map (vertical band)
    const river: ForbiddenZone = {
      name: '하천',
      rect: new Phaser.Geom.Rectangle(m.x, m.y, m.w * 0.10, m.h),
      color: 0xef476f,
    };
    // Underpass — bottom-center band
    const underpass: ForbiddenZone = {
      name: '지하차도',
      rect: new Phaser.Geom.Rectangle(m.x + m.w * 0.40, m.y + m.h * 0.78, m.w * 0.22, m.h * 0.22),
      color: 0xef476f,
    };
    this.zones = [river, underpass];

    for (const z of this.zones) {
      const r = z.rect;
      const overlay = this.add.rectangle(r.x + r.width / 2, r.y + r.height / 2, r.width, r.height, z.color, 0.35)
        .setStrokeStyle(2, z.color, 0.95).setDepth(2);
      void overlay;
      // Diagonal hatching for clear "danger" read
      const lines = this.add.graphics().setDepth(2);
      lines.lineStyle(2, z.color, 0.55);
      const step = 12;
      for (let off = -r.height; off < r.width; off += step) {
        const x1 = Math.max(r.x, r.x + off);
        const y1 = off < 0 ? r.y - off : r.y;
        const x2 = Math.min(r.x + r.width, r.x + off + r.height);
        const y2 = off + r.height < r.width ? r.y + r.height : r.y + r.width - off;
        lines.lineBetween(x1, y1, x2, y2);
      }
      this.add.text(r.x + r.width / 2, r.y + r.height / 2, `⚠ ${z.name}`, {
        fontFamily: FONTS.body, fontSize: '14px', color: '#ffffff', fontStyle: 'bold',
        backgroundColor: '#7a1f33', padding: { left: 8, right: 8, top: 4, bottom: 4 },
      }).setOrigin(0.5).setDepth(3);
    }
  }

  private drawMarkers(): void {
    const m = this.mapBounds;
    // School (start) — top-left area
    const sx = m.x + m.w * 0.18;
    const sy = m.y + m.h * 0.30;
    this.startPos = { x: sx, y: sy };
    this.startMarker = this.markerContainer(sx, sy, '🏫 학교', 0xffd166);

    // Home (end) — right area
    const ex = m.x + m.w * 0.82;
    const ey = m.y + m.h * 0.50;
    this.endPos = { x: ex, y: ey };
    this.endMarker = this.markerContainer(ex, ey, '🏠 집', 0x06d6a0);

    // Pulse the start marker so the player knows where to begin
    this.tweens.add({
      targets: this.startMarker,
      scale: 1.15,
      duration: 700,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  private markerContainer(x: number, y: number, label: string, color: number): Phaser.GameObjects.Container {
    const ring = this.add.circle(0, 0, 18, 0x000000, 0).setStrokeStyle(3, color);
    const dot = this.add.circle(0, 0, 9, color);
    const tag = this.add.text(0, -32, label, {
      fontFamily: FONTS.body, fontSize: '13px', color: '#f5f7ff', backgroundColor: '#0e1424',
      padding: { left: 6, right: 6, top: 3, bottom: 3 },
    }).setOrigin(0.5);
    return this.add.container(x, y, [ring, dot, tag]).setDepth(5);
  }

  private setupInput(): void {
    const m = this.mapBounds;
    // Capture pointer events on the whole map area
    const hitZone = this.add.rectangle(m.x + m.w / 2, m.y + m.h / 2, m.w, m.h, 0xffffff, 0).setDepth(8);
    hitZone.setInteractive();

    hitZone.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.gliding) return; // wait for the celebration walker to finish
      // Clear any previous path so the player can immediately try again
      if (!this.isDrawing && this.path.length > 0) {
        this.pathGraphics.clear();
        this.path = [];
      }
      // Must start near the school marker
      const d = Phaser.Math.Distance.Between(pointer.x, pointer.y, this.startPos.x, this.startPos.y);
      if (d > 30) {
        this.feedbackText.setText('학교에서 시작해야 해요. 노란 점부터 누르세요.').setColor('#ffd166');
        return;
      }
      this.beginPath();
    });

    hitZone.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (!this.isDrawing) return;
      const p = new Phaser.Math.Vector2(pointer.x, pointer.y);
      // Constrain to map bounds — leaving the map ends the stroke
      if (!Phaser.Geom.Rectangle.Contains(new Phaser.Geom.Rectangle(m.x, m.y, m.w, m.h), p.x, p.y)) {
        this.fail('지도 밖으로 벗어났어요.');
        return;
      }
      // Forbidden-zone check
      for (const z of this.zones) {
        if (z.rect.contains(p.x, p.y)) {
          this.fail(`⚠ ${z.name}을(를) 지나갔어요. 폭우 중엔 절대 X — 고지대 우회로로 다시.`);
          return;
        }
      }
      this.path.push(p);
      this.redrawPath(0x06d6a0);
    });

    hitZone.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (!this.isDrawing) return;
      const d = Phaser.Math.Distance.Between(pointer.x, pointer.y, this.endPos.x, this.endPos.y);
      if (d > 30) {
        this.fail('집에 도착하기 전에 손을 떼셨어요. 한 번에 이어서 그어야 해요.');
        return;
      }
      this.succeed();
    });
  }

  private beginPath(): void {
    this.path = [new Phaser.Math.Vector2(this.startPos.x, this.startPos.y)];
    this.isDrawing = true;
    this.feedbackText.setText('좋아 — 끊지 말고 집까지 그어보세요.').setColor('#06d6a0');
    // Stop start marker pulse for clarity
    this.tweens.killTweensOf(this.startMarker);
    this.startMarker.setScale(1);
    playSfx(this, 'sfx_select', 0.6);
  }

  private redrawPath(color: number): void {
    this.pathGraphics.clear();
    if (this.path.length < 2) return;
    this.pathGraphics.lineStyle(5, color, 0.95);
    this.pathGraphics.beginPath();
    this.pathGraphics.moveTo(this.path[0].x, this.path[0].y);
    for (let i = 1; i < this.path.length; i++) {
      this.pathGraphics.lineTo(this.path[i].x, this.path[i].y);
    }
    this.pathGraphics.strokePath();
  }

  private fail(reason: string): void {
    this.isDrawing = false;
    this.feedbackText.setText(`✕ ${reason}`).setColor('#ef476f');
    this.redrawPath(0xef476f);
    playSfx(this, 'sfx_wrong', 0.7);
    this.cameras.main.shake(220, 0.004);
    // Auto-reset after a beat
    this.time.delayedCall(1100, () => this.resetPath());
  }

  private resetPath(): void {
    if (this.gliding) return;
    this.path = [];
    this.isDrawing = false;
    this.pathGraphics.clear();
    this.feedbackText.setText('학교(노란 점) 위에서 다시 시작해보세요.').setColor('#c7d1ec');
    this.tweens.add({
      targets: this.startMarker, scale: 1.15,
      duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
    });
  }

  private succeed(): void {
    this.isDrawing = false;
    this.gliding = true;
    this.successCount += 1;
    this.redrawPath(0xffd166);
    const msg = this.successCount === 1
      ? '✓ 안전한 길로 도착! 더 다양한 경로를 시도해봐도 좋아요. ("다음으로 →" 누르면 끝)'
      : `✓ 또 도착! (${this.successCount}번째)  더 시도해도 되고, 다음으로 넘어가도 돼요.`;
    this.feedbackText.setText(msg).setColor('#06d6a0');
    playSfx(this, 'sfx_correct');
    this.setNextButtonEnabled(true);
    this.tweens.add({
      targets: this.endMarker, scale: 1.3, duration: 250,
      yoyo: true, repeat: 2, ease: 'Sine.easeInOut',
    });
    this.glideAlongPath(() => {
      this.gliding = false;
    });
  }

  private glideAlongPath(done: () => void): void {
    if (this.path.length < 2) { done(); return; }
    const useSprite = this.textures.exists('spr_walker_student');
    let walker: Phaser.GameObjects.GameObject;
    if (useSprite) {
      const img = this.add.image(this.path[0].x, this.path[0].y, 'spr_walker_student').setDepth(15);
      const ratio = (img.width || 1) / (img.height || 1);
      img.setDisplaySize(40 * ratio, 40);
      walker = img;
    } else {
      walker = this.add.circle(this.path[0].x, this.path[0].y, 8, 0xffd166).setStrokeStyle(2, 0x000000).setDepth(15);
    }
    let i = 0;
    const step = () => {
      i++;
      if (i >= this.path.length) {
        done();
        return;
      }
      const p = this.path[i];
      this.tweens.add({
        targets: walker, x: p.x, y: p.y,
        duration: Math.max(20, 800 / this.path.length),
        ease: 'Linear',
        onComplete: step,
      });
    };
    step();
  }

  private makeButton(x: number, y: number, w: number, h: number, label: string, onClick: () => void, primary = false): Phaser.GameObjects.Container {
    const fillColor = primary ? COLORS.accent : COLORS.panel;
    const bg = this.add.rectangle(0, 0, w, h, fillColor, 0.95)
      .setStrokeStyle(2, primary ? COLORS.accentDeep : COLORS.inkMuted);
    const text = this.add.text(0, 0, label, {
      fontFamily: FONTS.body, fontSize: '14px',
      color: primary ? '#1a2540' : '#f5f7ff',
      fontStyle: primary ? 'bold' : 'normal',
    }).setOrigin(0.5);
    const c = this.add.container(x, y, [bg, text]).setSize(w, h).setDepth(20);
    c.setInteractive(new Phaser.Geom.Rectangle(-w / 2, -h / 2, w, h), Phaser.Geom.Rectangle.Contains);
    c.on('pointerover', () => bg.setStrokeStyle(2, COLORS.accent));
    c.on('pointerout', () => bg.setStrokeStyle(2, primary ? COLORS.accentDeep : COLORS.inkMuted));
    c.on('pointerup', () => { playSfx(this, 'sfx_click', 0.5); onClick(); });
    return c;
  }

  /** Visually toggle the next-button between dim/disabled and active states. */
  private setNextButtonEnabled(enabled: boolean): void {
    if (!this.nextBtn) return;
    const bg = this.nextBtn.list[0] as Phaser.GameObjects.Rectangle;
    const text = this.nextBtn.list[1] as Phaser.GameObjects.Text;
    if (enabled) {
      bg.setFillStyle(COLORS.accent, 0.95).setStrokeStyle(2, COLORS.accentDeep);
      text.setColor('#1a2540').setFontStyle('bold');
    } else {
      bg.setFillStyle(0x40455c, 0.85).setStrokeStyle(2, COLORS.inkMuted);
      text.setColor('#8aa0d0').setFontStyle('normal');
    }
  }

  private finish(): void {
    const parent = this.scene.get(this.parentScene);
    parent.events.emit('minigame:done');
    this.scene.stop();
  }
}
