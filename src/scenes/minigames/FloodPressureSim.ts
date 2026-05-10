import Phaser from 'phaser';
import { COLORS, FONTS, GAME_HEIGHT, GAME_WIDTH } from '@/config';
import { playSfx } from '@/utils/audio';

interface SceneData { parent?: string; }

/**
 * Slider lifts water level; "force needed to open door" gauge climbs nonlinearly.
 * At 30cm the gauge crosses the player's max strength line.
 */
export class FloodPressureSim extends Phaser.Scene {
  private parentScene = 'Chapter';
  private waterLevelCm = 0;
  private waterRect!: Phaser.GameObjects.Rectangle;
  private slider!: Phaser.GameObjects.Container;
  private knob!: Phaser.GameObjects.Rectangle;
  private gaugeFill!: Phaser.GameObjects.Rectangle;
  private gaugeMaxLine!: Phaser.GameObjects.Rectangle;
  private gaugeText!: Phaser.GameObjects.Text;
  private statusText!: Phaser.GameObjects.Text;
  private tryDoorBtn!: Phaser.GameObjects.Container;
  private hintText!: Phaser.GameObjects.Text;

  // ── Mash-attempt state ───────────────────────────────────────────────
  /** Accumulated press-force this attempt. Decays continuously. */
  private forceLevel = 0;
  /** Force required to open the door at the current water level. */
  private threshold = 0;
  /** True while the timed press window is open. */
  private isAttempting = false;
  /** Wall-clock end time of the current attempt, in scene.time.now units. */
  private attemptEndTime = 0;
  /** How many failed attempts so far — affects which hint we show. */
  private failCount = 0;
  /** UI elements that exist only during an attempt. */
  private forceMeterFill?: Phaser.GameObjects.Rectangle;
  private forceMeterTrack?: Phaser.GameObjects.Rectangle;
  private thresholdMarker?: Phaser.GameObjects.Rectangle;
  private timerBar?: Phaser.GameObjects.Rectangle;
  private timerBarMax = 1;

  // Tuning. With PRESS_GAIN=11, DECAY=30/sec, max press rate ~6/sec:
  //   max accumulation = 66 - 30 = 36/sec; over 5s window = ~180.
  // Threshold formula crosses 180 around 38cm — so > ~40cm is mathematically
  // impossible no matter how fast the player presses. That's the whole point:
  // the player feels the "30cm rule" in their fingers.
  private readonly PRESS_GAIN = 11;
  private readonly DECAY_RATE = 30;
  private readonly ATTEMPT_DURATION_MS = 5000;

  constructor() {
    super('FloodPressureSim');
  }

  init(data: SceneData): void {
    this.parentScene = data?.parent ?? 'Chapter';
    this.waterLevelCm = 0;
    this.forceLevel = 0;
    this.threshold = 0;
    this.isAttempting = false;
    this.attemptEndTime = 0;
    this.failCount = 0;
    this.forceMeterFill = undefined;
    this.forceMeterTrack = undefined;
    this.thresholdMarker = undefined;
    this.timerBar = undefined;
  }

  create(): void {
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x0b101e, 0.94).setInteractive();
    this.add.text(GAME_WIDTH / 2, 36, '수위와 문 — 어디까지 열 수 있을까?', {
      fontFamily: FONTS.display, fontSize: '28px', color: '#ffd166', fontStyle: 'bold',
    }).setOrigin(0.5);
    this.add.text(GAME_WIDTH / 2, 70, '아래 슬라이더로 차 안 수위를 올려보세요.', {
      fontFamily: FONTS.body, fontSize: '14px', color: '#c7d1ec',
      wordWrap: { width: 900 }, align: 'center',
    }).setOrigin(0.5);

    this.drawCarPanel();
    this.drawGauge();
    this.drawSlider();

    this.statusText = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT - 110, '', {
      fontFamily: FONTS.body, fontSize: '16px', color: '#c7d1ec', wordWrap: { width: GAME_WIDTH - 200 }, align: 'center',
    }).setOrigin(0.5);

    this.tryDoorBtn = this.makeButton(GAME_WIDTH / 2 - 130, GAME_HEIGHT - 60, 240, 44, '문 열기 도전', () => this.handlePressOrStart());
    this.makeButton(GAME_WIDTH / 2 + 140, GAME_HEIGHT - 60, 240, 44, '다음으로 →', () => this.finish(), 0x40455c, '#f5f7ff');

    this.hintText = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT - 26, '여러 수위에서 도전해보고 — 한계를 *직접 손가락으로* 느껴보세요.', {
      fontFamily: FONTS.body, fontSize: '12px', color: '#8aa0d0',
    }).setOrigin(0.5);

    // Mash UI — built once, hidden until an attempt starts.
    this.buildAttemptUI();

    // Keyboard: Space/Enter for rapid presses during an attempt.
    if (this.input.keyboard) {
      this.input.keyboard.on('keydown-SPACE', () => this.handlePressOrStart());
      this.input.keyboard.on('keydown-ENTER', () => this.handlePressOrStart());
    }

    // Auto-knock: as water rises, the trapped person grows more frantic.
    this.time.addEvent({
      delay: 600,
      loop: true,
      callback: () => this.maybeAutoKnock(),
    });

    this.updateAll();
  }

  /**
   * Force needed (in arbitrary units) to open the door at the current water level.
   * Designed so PRESS_GAIN=11 / DECAY=30 / 5-second window can reach ~180 max,
   * which crosses the threshold around ~38cm. Above that, no human button-mash rate
   * can keep up with the water pressure — exactly the lesson.
   */
  private computeThreshold(cm: number): number {
    if (cm <= 0) return 25;
    return 25 + Math.pow(cm / 30, 1.6) * 110;
  }

  private buildAttemptUI(): void {
    // Horizontal force bar in the bottom-center band, hidden until attempt begins.
    const cx = GAME_WIDTH / 2;
    const y = GAME_HEIGHT - 110;
    const barW = 380;
    const barH = 22;
    this.forceMeterTrack = this.add.rectangle(cx, y, barW, barH, 0x1a2540, 0.95)
      .setStrokeStyle(2, COLORS.inkMuted).setVisible(false);
    this.forceMeterFill = this.add.rectangle(cx - barW / 2, y, 0, barH - 4, 0x06d6a0).setOrigin(0, 0.5).setVisible(false);
    // Threshold marker — vertical line on the bar
    this.thresholdMarker = this.add.rectangle(cx - barW / 2, y, 4, barH + 14, 0xef476f).setOrigin(0, 0.5).setVisible(false);

    // Timer bar above the force bar
    const timerW = 380;
    this.timerBar = this.add.rectangle(cx - timerW / 2, y - 24, timerW, 6, 0xffd166).setOrigin(0, 0.5).setVisible(false);
    this.timerBarMax = timerW;

    // Labels
    this.add.text(cx - barW / 2, y - 40, '내 힘', {
      fontFamily: FONTS.body, fontSize: '11px', color: '#06d6a0',
    }).setOrigin(0, 0.5).setName('forceLabel').setVisible(false);
    this.add.text(cx + barW / 2, y - 40, '남은 시간', {
      fontFamily: FONTS.body, fontSize: '11px', color: '#ffd166',
    }).setOrigin(1, 0.5).setName('timerLabel').setVisible(false);
  }

  private setAttemptUIVisible(visible: boolean): void {
    this.forceMeterTrack?.setVisible(visible);
    this.forceMeterFill?.setVisible(visible);
    this.thresholdMarker?.setVisible(visible);
    this.timerBar?.setVisible(visible);
    (this.children.getByName('forceLabel') as Phaser.GameObjects.Text | null)?.setVisible(visible);
    (this.children.getByName('timerLabel') as Phaser.GameObjects.Text | null)?.setVisible(visible);
  }

  private personGroup!: Phaser.GameObjects.Container;
  /** Either a rectangle (fallback) or an Image (sprite). Tweened the same. */
  private personArm!: Phaser.GameObjects.GameObject & { x: number; y: number; angle: number };
  private knockBurst!: Phaser.GameObjects.Container;
  private doorRect!: Phaser.GameObjects.Rectangle;
  private personBody?: Phaser.GameObjects.Image; // sprite version (calm/panic toggle)
  private waterSprite?: Phaser.GameObjects.Image; // sprite version of water surface
  private waterFullScaleY = 1; // scaleY value that corresponds to full 100cm = 200px

  private drawCarPanel(): void {
    const cx = 320, cy = 320;
    const w = 380, h = 240;
    this.add.rectangle(cx, cy, w, h, COLORS.panel, 0.9).setStrokeStyle(2, COLORS.inkMuted);
    this.add.text(cx, cy - h / 2 + 18, '차 안 단면', {
      fontFamily: FONTS.body, fontSize: '14px', color: '#ffd166', fontStyle: 'bold',
    }).setOrigin(0.5);

    // Optional car interior background sprite — sits above the dark panel, below
    // person/water/door visuals.
    if (this.textures.exists('spr_car_interior_cutaway')) {
      const car = this.add.image(cx, cy + 6, 'spr_car_interior_cutaway').setDepth(1);
      const ratio = (car.width || 1) / (car.height || 1);
      const fitW = w - 16;
      const fitH = (w - 16) / ratio;
      // Constrain by panel height so it doesn't overflow.
      if (fitH > h - 30) {
        car.setDisplaySize((h - 30) * ratio, h - 30);
      } else {
        car.setDisplaySize(fitW, fitH);
      }
    }

    // Door silhouette (visual; sprite-aware: hide the rectangle if the car cutaway
    // already shows a door, but keep doorRect for the hit-test/rattle anchoring).
    const hasCarSprite = this.textures.exists('spr_car_interior_cutaway');
    this.doorRect = this.add.rectangle(cx - 80, cy + 10, 100, 160, 0x1a2540, hasCarSprite ? 0 : 1)
      .setStrokeStyle(hasCarSprite ? 0 : 1, COLORS.inkMuted)
      .setDepth(2);
    if (!hasCarSprite) {
      this.add.text(cx - 80, cy + 10, '문', { fontFamily: FONTS.body, fontSize: '14px', color: '#c7d1ec' }).setOrigin(0.5);
    }

    // Person — sprite if available, otherwise the original primitive figure.
    this.personGroup = this.add.container(cx + 40, cy + 10).setDepth(5);

    if (this.textures.exists('spr_driver_sitting_calm')) {
      const body = this.add.image(0, 0, 'spr_driver_sitting_calm');
      const ratio = (body.width || 1) / (body.height || 1);
      const targetH = 130;
      body.setDisplaySize(targetH * ratio, targetH);
      this.personBody = body;
      this.personGroup.add(body);
    } else {
      const head = this.add.circle(0, -20, 14, 0xffd166);
      const body = this.add.rectangle(0, 20, 30, 50, 0xffd166);
      this.personGroup.add([body, head]);
    }

    // Arm — separate sprite or primitive, pivot at the shoulder side.
    if (this.textures.exists('spr_driver_arm_knocking')) {
      const arm = this.add.image(-8, 0, 'spr_driver_arm_knocking').setOrigin(1, 0.5);
      const ratio = (arm.width || 1) / (arm.height || 1);
      const armH = 18;
      arm.setDisplaySize(armH * ratio, armH);
      this.personArm = arm as unknown as Phaser.GameObjects.GameObject & { x: number; y: number; angle: number };
    } else {
      const arm = this.add.rectangle(-8, 0, 28, 6, 0xffd166).setOrigin(1, 0.5);
      this.personArm = arm as unknown as Phaser.GameObjects.GameObject & { x: number; y: number; angle: number };
    }
    this.personGroup.add(this.personArm);

    // Knock burst container — children spawned per knock.
    this.knockBurst = this.add.container(cx - 30, cy).setDepth(6);

    // Idle bob to suggest "alive but stuck"
    this.tweens.add({
      targets: this.personGroup,
      y: cy + 16,
      duration: 1400,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1,
    });

    // Water surface — sprite tile if available, otherwise the colored rectangle.
    if (this.textures.exists('spr_water_surface')) {
      const water = this.add.image(cx, cy + 90, 'spr_water_surface').setOrigin(0.5, 1).setDepth(7);
      // Width scale fits the panel width; full height scale matches the 200px ruler range.
      const fullScaleX = (w - 16) / (water.width || 1);
      this.waterFullScaleY = 200 / (water.height || 1);
      water.setScale(fullScaleX, 0); // start empty (height 0)
      water.setAlpha(0.85);
      this.waterSprite = water;
      // Subtle water shimmer — slight x oscillation
      this.tweens.add({
        targets: water,
        x: cx + 2,
        duration: 2200,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }
    this.waterRect = this.add.rectangle(cx, cy + 90, w - 16, 200, 0x4cc9f0, this.waterSprite ? 0 : 0.55)
      .setOrigin(0.5, 1).setDepth(this.waterSprite ? 0 : 7);
    this.waterRect.scaleY = 0;

    // depth ruler
    for (let cm = 0; cm <= 100; cm += 20) {
      const y = cy + 90 - (cm / 100) * 200;
      this.add.line(cx + w / 2 - 10, y, 0, 0, 8, 0, 0xc7d1ec, 0.6).setDepth(8);
      this.add.text(cx + w / 2 - 16, y, `${cm}cm`, {
        fontFamily: FONTS.body, fontSize: '10px', color: '#c7d1ec',
      }).setOrigin(1, 0.5).setDepth(8);
    }
  }

  /** Toggle calm/panic body sprite based on water depth. Called from updateAll. */
  private updatePersonMood(cm: number): void {
    if (!this.personBody) return;
    const panicKey = 'spr_driver_panic_arms_up';
    const calmKey = 'spr_driver_sitting_calm';
    const desired = cm >= 30 && this.textures.exists(panicKey) ? panicKey : calmKey;
    if (this.personBody.texture.key !== desired && this.textures.exists(desired)) {
      this.personBody.setTexture(desired);
      // Re-apply display size since setTexture resets scale to 1.
      const ratio = (this.personBody.width || 1) / (this.personBody.height || 1);
      this.personBody.setDisplaySize(130 * ratio, 130);
    }
  }

  private drawGauge(): void {
    const x = 760, y = 200;
    const w = 360, h = 280;
    this.add.rectangle(x + w / 2, y + h / 2, w, h, COLORS.panel, 0.9).setStrokeStyle(2, COLORS.inkMuted);
    this.add.text(x + w / 2, y + 22, '문을 여는 데 필요한 힘', {
      fontFamily: FONTS.body, fontSize: '14px', color: '#ffd166', fontStyle: 'bold',
    }).setOrigin(0.5);

    // Vertical gauge
    const gx = x + 70;
    const gtopY = y + 60;
    const gh = 200;
    this.add.rectangle(gx, gtopY + gh / 2, 38, gh, 0x1a2540).setStrokeStyle(1, COLORS.inkMuted);
    // Full-size rect; scaleY drives the fill height from bottom.
    this.gaugeFill = this.add.rectangle(gx, gtopY + gh, 32, gh, 0xef476f).setOrigin(0.5, 1);
    this.gaugeFill.scaleY = 0;
    // Player max line (you can push this much, ~250N for a teen)
    this.gaugeMaxLine = this.add.rectangle(gx, gtopY + gh - gh * 0.35, 60, 2, 0x06d6a0);
    this.add.text(gx + 38, gtopY + gh - gh * 0.35, '← 사람 한 명이 밀 수 있는 한계', {
      fontFamily: FONTS.body, fontSize: '11px', color: '#06d6a0',
    }).setOrigin(0, 0.5);

    this.gaugeText = this.add.text(x + 220, gtopY + 30, '', {
      fontFamily: FONTS.body, fontSize: '20px', color: '#f5f7ff', fontStyle: 'bold',
    }).setOrigin(0, 0);

    this.add.text(x + 220, gtopY + 70, '', { fontFamily: FONTS.body, fontSize: '12px', color: '#c7d1ec' }).setOrigin(0, 0);
  }

  private drawSlider(): void {
    const cx = GAME_WIDTH / 2;
    const y = 580;
    this.add.text(cx, y - 30, '수위 (cm)', {
      fontFamily: FONTS.body, fontSize: '14px', color: '#c7d1ec',
    }).setOrigin(0.5);

    const trackW = 720;
    const track = this.add.rectangle(cx, y, trackW, 8, COLORS.panelLight).setStrokeStyle(1, COLORS.inkMuted);
    void track;

    // Tick marks
    for (let i = 0; i <= 10; i++) {
      const tx = cx - trackW / 2 + (i / 10) * trackW;
      this.add.rectangle(tx, y, 2, 14, COLORS.inkMuted);
      this.add.text(tx, y + 14, `${i * 10}`, { fontFamily: FONTS.body, fontSize: '10px', color: '#8aa0d0' }).setOrigin(0.5, 0);
    }

    this.knob = this.add.rectangle(cx - trackW / 2, y, 24, 36, COLORS.accent).setStrokeStyle(2, COLORS.accentDeep);
    this.knob.setInteractive({ draggable: true, useHandCursor: true });
    this.input.setDraggable(this.knob);
    this.input.on('drag', (_p: Phaser.Input.Pointer, obj: Phaser.GameObjects.Rectangle, dragX: number) => {
      if (obj !== this.knob) return;
      const minX = cx - trackW / 2;
      const maxX = cx + trackW / 2;
      const x = Phaser.Math.Clamp(dragX, minX, maxX);
      this.knob.x = x;
      const t = (x - minX) / (maxX - minX);
      this.waterLevelCm = Math.round(t * 100);
      this.updateAll();
    });

    // Click to set
    const hit = this.add.rectangle(cx, y, trackW, 36, 0x000000, 0).setInteractive({ useHandCursor: true });
    hit.on('pointerdown', (p: Phaser.Input.Pointer) => {
      const minX = cx - trackW / 2;
      const maxX = cx + trackW / 2;
      const x = Phaser.Math.Clamp(p.x, minX, maxX);
      this.knob.x = x;
      const t = (x - minX) / (maxX - minX);
      this.waterLevelCm = Math.round(t * 100);
      this.updateAll();
    });
    this.slider = this.add.container();
  }

  /** force ratio vs player max (1.0 = at limit). */
  private forceRatio(): number {
    // Approx: door requires ~ (h/H_door)^2 * waterPressure;
    // simple model: ratio = (cm/30)^1.6 — at 30cm cross 1.0
    const cm = this.waterLevelCm;
    if (cm <= 0) return 0;
    return Math.pow(cm / 30, 1.6);
  }

  private updateAll(): void {
    const cm = this.waterLevelCm;
    // Water fills 0..1 vertical scale = 0..100cm (matches ruler 200px range).
    this.waterRect.scaleY = cm / 100;
    if (this.waterSprite) {
      this.waterSprite.scaleY = this.waterFullScaleY * (cm / 100);
    }
    this.updatePersonMood(cm);

    const ratio = this.forceRatio();
    // Gauge shows 0..2.5x; scale drives fill from bottom (origin 0.5,1).
    this.gaugeFill.scaleY = Phaser.Math.Clamp(ratio, 0, 2.5) / 2.5;
    this.gaugeFill.setFillStyle(ratio < 0.7 ? 0x06d6a0 : ratio < 1 ? 0xffd166 : 0xef476f);

    this.gaugeText.setText(`수위 ${cm} cm  ·  배율 ${ratio.toFixed(2)}x`);

    // status hint
    if (cm < 15) this.statusText.setText('얕아 보여. 문이 어렵지 않게 열려.');
    else if (cm < 30) this.statusText.setText('점점 무거워져. 어른도 힘이 들기 시작해.');
    else if (cm < 60) this.statusText.setText('한 사람으론 못 열어. 두 명이 같이 밀어도 어려워.');
    else this.statusText.setText('완전히 못 연다고 보면 돼. 창문 깨고 빠져나오는 게 답.');
    this.statusText.setColor(cm < 30 ? '#06d6a0' : cm < 60 ? '#ffd166' : '#ef476f');
  }

  /** Single entry point for the press button + Space/Enter. Either starts an
   *  attempt, or registers a press if one's already in progress. */
  private handlePressOrStart(): void {
    if (this.isAttempting) {
      this.registerPress();
    } else {
      this.startAttempt();
    }
  }

  private startAttempt(): void {
    this.isAttempting = true;
    this.forceLevel = 0;
    this.threshold = this.computeThreshold(this.waterLevelCm);
    this.attemptEndTime = this.time.now + this.ATTEMPT_DURATION_MS;

    this.setAttemptUIVisible(true);
    // Position threshold marker on the bar, capped so impossible levels show "off the chart"
    const barW = 380;
    const cx = GAME_WIDTH / 2;
    const visualMax = 200; // bar's "100% full" maps to 200 force units
    const tFraction = Math.min(1, this.threshold / visualMax);
    if (this.thresholdMarker) this.thresholdMarker.x = cx - barW / 2 + tFraction * barW;

    this.flashFeedback('5초 안에 PRESS! 연타로 힘을 채워!', '#ffd166');
    this.setButtonLabel('PRESS!');
  }

  private registerPress(): void {
    this.forceLevel += this.PRESS_GAIN;
    playSfx(this, 'sfx_click', 0.4, 80);
    this.playKnock(true);
    // Tiny button bounce
    const bg = this.tryDoorBtn.list[0] as Phaser.GameObjects.Rectangle;
    const text = this.tryDoorBtn.list[1] as Phaser.GameObjects.Text;
    if (bg && text) {
      this.tweens.killTweensOf([bg, text]);
      bg.setScale(1.08); text.setScale(1.08);
      this.tweens.add({ targets: [bg, text], scaleX: 1, scaleY: 1, duration: 90, ease: 'Quad.easeOut' });
    }
  }

  private endAttempt(): void {
    this.isAttempting = false;
    this.setAttemptUIVisible(false);
    this.setButtonLabel('문 열기 도전');

    const succeeded = this.forceLevel >= this.threshold;
    if (succeeded) {
      playSfx(this, 'sfx_correct', 1, 600);
      this.flashFeedback(`✓ 문이 열렸다! (힘 ${Math.round(this.forceLevel)} / 필요 ${Math.round(this.threshold)})`, '#06d6a0');
      this.failCount = 0;
      return;
    }

    this.failCount++;
    playSfx(this, 'sfx_wrong', 1, 600);
    this.cameras.main.shake(220, 0.004);

    // Educational messaging — gets sharper as the player keeps trying at high water.
    const cm = this.waterLevelCm;
    let msg: string;
    if (cm <= 30) {
      msg = `더 빨리! 힘 ${Math.round(this.forceLevel)} / 필요 ${Math.round(this.threshold)} — 다시 도전.`;
    } else if (cm <= 50) {
      msg = `한 사람으론 거의 안 돼 — ${Math.round(this.forceLevel)}/${Math.round(this.threshold)}. 두 명이라도 어렵다.`;
    } else {
      msg = `꿈쩍도 안 해. ${Math.round(this.forceLevel)}/${Math.round(this.threshold)} — 이 수위에선 *사람 힘으로 절대* 안 열린다.`;
    }
    if (this.failCount >= 2 && cm > 45) {
      msg += '  →  이때는 *창문 모서리*를 깨고 빠져나오는 게 답.';
    }
    this.flashFeedback(msg, '#ef476f');
  }

  private setButtonLabel(label: string): void {
    const text = this.tryDoorBtn.list[1] as Phaser.GameObjects.Text | undefined;
    if (text) text.setText(label);
  }

  // Phaser lifecycle: drives force decay + timer countdown during an attempt.
  update(_time: number, delta: number): void {
    if (!this.isAttempting) return;
    // Decay
    this.forceLevel = Math.max(0, this.forceLevel - this.DECAY_RATE * (delta / 1000));
    // Update force bar fill
    if (this.forceMeterFill) {
      const barW = 380;
      const visualMax = 200;
      const fillPct = Phaser.Math.Clamp(this.forceLevel / visualMax, 0, 1);
      this.forceMeterFill.width = (barW - 4) * fillPct;
      // Color based on relative to threshold
      const r = this.forceLevel / Math.max(1, this.threshold);
      const color = r >= 1 ? 0x06d6a0 : r >= 0.6 ? 0xffd166 : 0xef476f;
      this.forceMeterFill.setFillStyle(color);
    }
    // Timer
    const remaining = Math.max(0, this.attemptEndTime - _time);
    if (this.timerBar) {
      const remPct = remaining / this.ATTEMPT_DURATION_MS;
      this.timerBar.width = this.timerBarMax * remPct;
    }
    if (remaining <= 0) {
      this.endAttempt();
    }
  }

  /** Trapped-person panicking on the door. Frequency ramps with water depth. */
  private maybeAutoKnock(): void {
    const cm = this.waterLevelCm;
    if (cm < 15) return;
    // Probability per tick: 15cm = 10%, 50cm = 50%, 100cm = 100%
    const p = Phaser.Math.Clamp((cm - 10) / 90, 0, 1);
    if (Math.random() < p) this.playKnock(false);
  }

  private playKnock(forceful: boolean): void {
    if (!this.personGroup || !this.personArm) return;
    // Swing arm forward (toward the door = negative x rotation around shoulder)
    const swingAngle = forceful ? -55 : -40;
    this.tweens.add({
      targets: this.personArm,
      angle: { from: 0, to: swingAngle },
      duration: 110,
      ease: 'Quad.easeIn',
      yoyo: true,
      onYoyo: () => this.spawnKnockBurst(forceful),
    });
    // Whole-body shudder
    this.tweens.add({
      targets: this.personGroup,
      x: { from: this.personGroup.x - (forceful ? 6 : 3), to: this.personGroup.x },
      duration: 200,
      ease: 'Quad.easeOut',
    });
    // Door rattles
    if (this.doorRect) {
      this.tweens.add({
        targets: this.doorRect,
        x: { from: this.doorRect.x - (forceful ? 4 : 2), to: this.doorRect.x },
        duration: 150,
        ease: 'Quad.easeOut',
      });
    }
    if (forceful) playSfx(this, 'sfx_click', 0.6, 200);
  }

  private spawnKnockBurst(forceful: boolean): void {
    const x = 320 - 70; // near door inner edge
    const y = 320;
    if (this.textures.exists('spr_knock_impact_burst')) {
      const burst = this.add.image(x, y, 'spr_knock_impact_burst').setDepth(10).setAlpha(0).setScale(0.4);
      const ratio = (burst.width || 1) / (burst.height || 1);
      const sz = forceful ? 56 : 40;
      burst.setDisplaySize(sz * ratio, sz);
      this.tweens.add({
        targets: burst,
        alpha: { from: 0.95, to: 0 },
        scale: forceful ? 1.2 : 0.95,
        duration: 280,
        ease: 'Quad.easeOut',
        onComplete: () => burst.destroy(),
      });
      return;
    }
    // Fallback: comic-style line burst from primitive shapes
    const lines = forceful ? 4 : 2;
    for (let i = 0; i < lines; i++) {
      const ang = (i - (lines - 1) / 2) * 0.35 + Math.PI; // pointing left
      const len = forceful ? 18 : 12;
      const ex = x + Math.cos(ang) * len;
      const ey = y + Math.sin(ang) * len;
      const ln = this.add.line(0, 0, x, y, ex, ey, 0xffd166, 1).setLineWidth(2).setOrigin(0, 0);
      this.tweens.add({
        targets: ln,
        alpha: 0,
        duration: 260,
        onComplete: () => ln.destroy(),
      });
    }
  }

  private flashFeedback(text: string, color: string): void {
    const t = this.add.text(GAME_WIDTH / 2, 130, text, {
      fontFamily: FONTS.body, fontSize: '20px', color, fontStyle: 'bold',
    }).setOrigin(0.5);
    this.tweens.add({ targets: t, alpha: 0, y: 100, duration: 1400, onComplete: () => t.destroy() });
  }

  private makeButton(x: number, y: number, w: number, h: number, label: string, onClick: () => void, fill: number = COLORS.accent, color = '#1a2540'): Phaser.GameObjects.Container {
    const bg = this.add.rectangle(0, 0, w, h, fill).setStrokeStyle(2, fill === COLORS.accent ? COLORS.accentDeep : COLORS.inkMuted);
    const text = this.add.text(0, 0, label, {
      fontFamily: FONTS.body, fontSize: '17px', color, fontStyle: 'bold',
    }).setOrigin(0.5);
    const c = this.add.container(x, y, [bg, text]).setSize(w, h);
    c.setInteractive(new Phaser.Geom.Rectangle(-w / 2, -h / 2, w, h), Phaser.Geom.Rectangle.Contains);
    c.on('pointerup', () => { playSfx(this, 'sfx_click'); onClick(); });
    return c;
  }

  private finish(): void {
    const parent = this.scene.get(this.parentScene);
    parent.events.emit('minigame:done');
    this.scene.stop();
  }
}
