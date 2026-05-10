import Phaser from 'phaser';
import { COLORS, FONTS, GAME_HEIGHT, GAME_WIDTH } from '@/config';
import { playSfx } from '@/utils/audio';

interface KitItem {
  key: string;
  label: string;
  correct: boolean;
  reason: string;
}

const ITEMS: KitItem[] = [
  { key: 'item_flashlight_off', label: '손전등', correct: true, reason: '정전 대비 — 보조배터리도 함께.' },
  { key: 'item_powerbank_vertical', label: '보조배터리', correct: true, reason: '휴대폰은 신고·정보의 생명줄.' },
  { key: 'item_whistle', label: '호루라기', correct: true, reason: '소리는 물·잔해를 뚫는다. 3회 반복이 구조 신호.' },
  { key: 'item_water_bottle_full', label: '생수', correct: true, reason: '수돗물이 오염될 수 있어. 1인 1L 이상.' },
  { key: 'item_energy_bar', label: '에너지바', correct: true, reason: '오래 보관 가능, 쉽게 소화.' },
  { key: 'item_ziplock_documents', label: '신분증·연락처 사본', correct: true, reason: '비닐백에 넣어 방수.' },
  { key: 'item_ziplock_yellow', label: '비옷·우의', correct: true, reason: '우산보다 양손이 자유로운 비옷이 안전.' },

  { key: 'item_water_bottle_empty', label: '빈 물병', correct: false, reason: '빈 병은 응급 상황에서 의미 없어.' },
  { key: 'item_book', label: '교과서', correct: false, reason: '무게만 늘리고 도움 안 돼.' },
  { key: 'item_food_voucher', label: '식권', correct: false, reason: '정전·고립 시 점포는 못 써.' },
  { key: 'item_game_console', label: '게임기', correct: false, reason: '재미는 위험 지나간 후에.' },
  { key: 'item_hair_dryer', label: '헤어드라이어', correct: false, reason: '전기·물은 위험. 침수 후엔 *절대* 사용 금지.' },
  { key: 'item_scissors', label: '가위', correct: false, reason: '용도가 너무 좁아. 다목적 도구가 낫다.' },
  { key: 'item_spray_bottle', label: '스프레이', correct: false, reason: '평상시 청소용. 응급 키트엔 불필요.' },
  { key: 'item_flashlight_on', label: '켜져있는 손전등', correct: false, reason: '같은 손전등이지만, 가방엔 *꺼서* 보관해야 배터리 안 닳아.' },
  { key: 'item_powerbank_horizontal', label: '보조배터리(다른 모양)', correct: false, reason: '이미 하나 챙겼다면 무게만 늘어.' },
];

const TARGET_COUNT = 7;
const CONVEYOR_Y = 380;
const CATCH_HALF_W = 100; // catch zone half-width — generous so faster items still feel fair
const ITEM_DURATION = 2000; // ms for an item to traverse the conveyor (snappier pace)
const SPAWN_DELAY = 180; // ms between an item exiting and the next entering

interface SceneData { parent?: string; }

export class EmergencyKitGame extends Phaser.Scene {
  private parentScene = 'Chapter';
  private bagSlots: Phaser.GameObjects.Rectangle[] = [];
  private bagItems: Map<number, Phaser.GameObjects.Container> = new Map();
  private feedbackText!: Phaser.GameObjects.Text;
  private grabBtn!: Phaser.GameObjects.Container;
  private progressText!: Phaser.GameObjects.Text;

  private slotsContainer!: Phaser.GameObjects.Container;
  private bagSprite?: Phaser.GameObjects.Image;
  private bagCenter = { x: 0, y: 0 };

  private studentImg?: Phaser.GameObjects.Image;
  private studentHomeX = 0;
  private studentHomeY = 0;

  private remainingPool: KitItem[] = [];
  private grabbedCorrect = new Set<string>();
  private wrongTriedKeys = new Set<string>();
  /** Currently visible item on the belt (null between spawns). */
  private currentItem: { kit: KitItem; sprite: Phaser.GameObjects.Image; tween: Phaser.Tweens.Tween } | null = null;
  /** Set true while the grab animation is playing — blocks further input briefly. */
  private locked = false;
  private finished = false;
  private catchZoneRect!: Phaser.GameObjects.Rectangle;

  constructor() {
    super('EmergencyKitGame');
  }

  init(data: SceneData): void {
    this.parentScene = data?.parent ?? 'Chapter';
    this.bagSlots = [];
    this.bagItems.clear();
    this.bagSprite = undefined;
    this.studentImg = undefined;
    this.remainingPool = Phaser.Utils.Array.Shuffle([...ITEMS]);
    this.grabbedCorrect.clear();
    this.wrongTriedKeys.clear();
    this.currentItem = null;
    this.locked = false;
    this.finished = false;
  }

  create(): void {
    this.cameras.main.setBackgroundColor(0x0b101e);
    const overlay = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x0b101e, 0.92);
    overlay.setInteractive(); // block clicks below

    // Title + subtitle (raised slightly so they don't crowd anything below)
    this.add.text(GAME_WIDTH / 2, 36, '비상가방 꾸리기', {
      fontFamily: FONTS.display, fontSize: '30px', color: '#ffd166', fontStyle: 'bold',
    }).setOrigin(0.5);
    this.add.text(GAME_WIDTH / 2, 70, '물건이 *가운데*에 올 때 GRAB! 버튼을 눌러 가방에 담으세요. 필요 없는 건 그냥 흘려보내세요.', {
      fontFamily: FONTS.body, fontSize: '14px', color: '#c7d1ec',
      wordWrap: { width: 1100 }, align: 'center',
    }).setOrigin(0.5);

    this.progressText = this.add.text(GAME_WIDTH / 2, 96, `0 / ${TARGET_COUNT}`, {
      fontFamily: FONTS.body, fontSize: '15px', color: '#06d6a0', fontStyle: 'bold',
    }).setOrigin(0.5);

    this.createBagPanel();
    this.placeStudent();
    this.drawConveyor();

    this.feedbackText = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT - 130, '', {
      fontFamily: FONTS.body, fontSize: '15px', color: '#c7d1ec', wordWrap: { width: 900 }, align: 'center',
    }).setOrigin(0.5);

    this.grabBtn = this.makeGrabButton(GAME_WIDTH / 2, GAME_HEIGHT - 60, 280, 64, () => this.tryGrab());

    // Keyboard support — Space and Enter both grab.
    if (this.input.keyboard) {
      this.input.keyboard.on('keydown-SPACE', () => this.tryGrab());
      this.input.keyboard.on('keydown-ENTER', () => this.tryGrab());
    }

    this.spawnNext();
  }

  // ── Conveyor & belt logic ─────────────────────────────────────────────────

  private drawConveyor(): void {
    const cx = GAME_WIDTH / 2;
    const cy = CONVEYOR_Y;
    // Belt background — thin track
    this.add.rectangle(cx, cy, GAME_WIDTH - 360, 8, COLORS.panelLight).setStrokeStyle(1, COLORS.inkMuted).setDepth(1);

    // Catch zone box — visible target
    this.catchZoneRect = this.add.rectangle(cx, cy, CATCH_HALF_W * 2, 130, 0xffd166, 0.06)
      .setStrokeStyle(2, COLORS.accent, 0.7).setDepth(1);
    this.add.text(cx, cy - 90, '↓ 여기서 GRAB! ↓', {
      fontFamily: FONTS.body, fontSize: '13px', color: '#ffd166', fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(2);

    // Side guides (showing direction)
    const arrow1 = this.add.text(80, cy, '→', { fontFamily: FONTS.body, fontSize: '24px', color: '#8aa0d0' }).setOrigin(0.5);
    const arrow2 = this.add.text(GAME_WIDTH - 350, cy, '→', { fontFamily: FONTS.body, fontSize: '24px', color: '#8aa0d0' }).setOrigin(0.5);
    this.tweens.add({ targets: [arrow1, arrow2], alpha: 0.3, duration: 700, yoyo: true, repeat: -1 });
  }

  private spawnNext(): void {
    if (this.finished) return;
    if (this.grabbedCorrect.size >= TARGET_COUNT) return;
    if (this.remainingPool.length === 0) {
      // Refill with items not yet grabbed (recycle wrong + missed correct)
      this.remainingPool = Phaser.Utils.Array.Shuffle(
        ITEMS.filter((i) => !this.grabbedCorrect.has(i.key)),
      );
      if (this.remainingPool.length === 0) return;
    }
    const item = this.remainingPool.shift()!;
    const startX = -90;
    const endX = GAME_WIDTH - 280; // disappear before reaching the bag panel
    const sprite = this.add.image(startX, CONVEYOR_Y, item.key).setDepth(20);
    const targetSize = 78;
    const scale = Math.min(targetSize / sprite.width, targetSize / sprite.height);
    sprite.setScale(scale);
    sprite.setAlpha(0);
    this.tweens.add({ targets: sprite, alpha: 1, duration: 200 });

    // Subtle item "rolling" — slow rotation so it feels like it's on a conveyor
    this.tweens.add({
      targets: sprite, angle: 8, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
    });

    const motion = this.tweens.add({
      targets: sprite,
      x: endX,
      duration: ITEM_DURATION,
      ease: 'Linear',
      onComplete: () => {
        // Item passed without being grabbed — fade out
        if (this.currentItem && this.currentItem.sprite === sprite) {
          this.currentItem = null;
          this.tweens.add({
            targets: sprite, alpha: 0, duration: 200,
            onComplete: () => sprite.destroy(),
          });
          this.time.delayedCall(SPAWN_DELAY, () => this.spawnNext());
        }
      },
    });

    this.currentItem = { kit: item, sprite, tween: motion };
  }

  private tryGrab(): void {
    if (this.finished || this.locked) return;
    if (!this.currentItem) {
      this.flashFeedback('지금은 잡을 게 없어.', '#8aa0d0');
      return;
    }
    const sx = this.currentItem.sprite.x;
    const cx = GAME_WIDTH / 2;
    const inZone = sx >= cx - CATCH_HALF_W && sx <= cx + CATCH_HALF_W;
    if (!inZone) {
      this.flashFeedback('아직 가운데가 아니야.', '#ffd166');
      playSfx(this, 'sfx_click', 0.5);
      return;
    }
    // In zone — process
    const item = this.currentItem.kit;
    this.currentItem.tween.stop();
    if (item.correct) {
      this.handleCorrect(item, this.currentItem.sprite);
    } else {
      this.handleWrong(item, this.currentItem.sprite);
    }
    this.currentItem = null;
  }

  private handleCorrect(item: KitItem, sprite: Phaser.GameObjects.Image): void {
    this.locked = true;
    this.grabbedCorrect.add(item.key);
    this.feedbackText.setText(`✓ "${item.label}" — ${item.reason}`).setColor('#06d6a0');
    playSfx(this, 'sfx_card_get', 0.6);
    this.updateProgress();
    // Pass the sprite's current screen position to placeInBag so the parabola
    // takes off from where the player saw the item.
    this.placeInBag(item, { x: sprite.x, y: sprite.y });
    // Destroy the conveyor sprite (placeInBag spawned its own flying clone)
    sprite.destroy();

    if (this.grabbedCorrect.size >= TARGET_COUNT) {
      this.finished = true;
      this.feedbackText.setText('완벽해! 7개 모두 챙겼어.').setColor('#06d6a0');
      playSfx(this, 'sfx_correct');
      this.playZipperClose();
      this.time.delayedCall(1800, () => this.finish());
      return;
    }
    // Resume after the placeInBag animation has played
    this.time.delayedCall(900, () => {
      this.locked = false;
      this.spawnNext();
    });
  }

  private handleWrong(item: KitItem, sprite: Phaser.GameObjects.Image): void {
    this.locked = true;
    this.wrongTriedKeys.add(item.key);
    this.feedbackText.setText(`✕ "${item.label}" — ${item.reason}`).setColor('#ef476f');
    playSfx(this, 'sfx_wrong', 0.6);
    // Red flash on the sprite + shake
    this.tweens.add({
      targets: sprite, x: { from: sprite.x - 8, to: sprite.x + 8 }, duration: 50,
      yoyo: true, repeat: 4,
      onComplete: () => {
        this.tweens.add({
          targets: sprite, alpha: 0, scale: sprite.scaleX * 0.4, duration: 280,
          onComplete: () => sprite.destroy(),
        });
      },
    });
    this.cameras.main.shake(160, 0.003);
    this.time.delayedCall(700, () => {
      this.locked = false;
      this.spawnNext();
    });
  }

  private updateProgress(): void {
    this.progressText.setText(`${this.grabbedCorrect.size} / ${TARGET_COUNT}`);
    const t = this.progressText;
    this.tweens.add({ targets: t, scale: 1.3, duration: 120, yoyo: true });
  }

  private flashFeedback(msg: string, color: string): void {
    this.feedbackText.setText(msg).setColor(color);
    this.tweens.add({
      targets: this.feedbackText, alpha: { from: 0.5, to: 1 }, duration: 180,
    });
  }

  // ── Bag panel + slots ─────────────────────────────────────────────────────

  private createBagPanel(): void {
    const x = GAME_WIDTH - 270;
    const y = 130;
    const panelW = 250;
    const panelH = 440;
    const panelCenterX = x + panelW / 2;
    const panelCenterY = y + panelH / 2;
    this.bagCenter = { x: panelCenterX, y: panelCenterY };

    this.add.rectangle(panelCenterX, panelCenterY, panelW, panelH, COLORS.panel, 0.9)
      .setStrokeStyle(2, COLORS.accent);

    if (this.textures.exists('spr_bag_open')) {
      const bag = this.add.image(panelCenterX, panelCenterY + 8, 'spr_bag_open').setAlpha(0.55);
      const ratio = (bag.width || 1) / (bag.height || 1);
      bag.setDisplaySize(panelW - 24, (panelW - 24) / ratio);
      this.bagSprite = bag;
    }

    this.add.text(panelCenterX, y + 16, `비상가방 (${TARGET_COUNT}개)`, {
      fontFamily: FONTS.body, fontSize: '15px', color: '#ffd166', fontStyle: 'bold',
    }).setOrigin(0.5);

    this.slotsContainer = this.add.container(panelCenterX, y + 76);
    const cellW = 88, cellH = 88, gap = 8;
    const cols = 2;
    for (let i = 0; i < TARGET_COUNT; i++) {
      const cx = (i % cols) * (cellW + gap) - ((cellW + gap) * (cols - 1)) / 2;
      const cy = Math.floor(i / cols) * (cellH + gap);
      const slot = this.add.rectangle(cx, cy, cellW, cellH, 0x10172a, 0.7)
        .setStrokeStyle(1, COLORS.inkMuted);
      this.slotsContainer.add(slot);
      this.bagSlots.push(slot);
    }
  }

  private placeStudent(): void {
    if (!this.textures.exists('char_student_normal')) return;
    const x = 870;
    const y = GAME_HEIGHT - 110;
    const img = this.add.image(x, y, 'char_student_normal').setOrigin(0.5, 1).setDepth(10);
    const targetH = 150;
    const ratio = (img.width || 1) / (img.height || 1);
    img.setDisplaySize(targetH * ratio, targetH);
    this.studentImg = img;
    this.studentHomeX = x;
    this.studentHomeY = y;
    this.tweens.add({
      targets: img, y: y - 3, duration: 1700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
    });
  }

  private animateStudentGrab(): void {
    if (!this.studentImg) return;
    const img = this.studentImg;
    this.tweens.add({
      targets: img, x: this.studentHomeX - 40, scaleX: -Math.abs(img.scaleX),
      duration: 220, ease: 'Sine.easeOut',
    });
    this.time.delayedCall(450, () => {
      this.tweens.add({
        targets: img, x: this.studentHomeX + 30, scaleX: Math.abs(img.scaleX),
        duration: 280, ease: 'Sine.easeInOut',
      });
    });
    this.time.delayedCall(900, () => {
      this.tweens.add({ targets: img, x: this.studentHomeX, duration: 240, ease: 'Sine.easeOut' });
    });
  }

  private placeInBag(item: KitItem, src: { x: number; y: number }): void {
    const idx = this.findFirstEmptySlot();
    if (idx < 0) return;
    const slot = this.bagSlots[idx];
    if (!this.textures.exists(item.key)) return;

    const targetX = this.slotsContainer.x + slot.x;
    const targetY = this.slotsContainer.y + slot.y;

    const img = this.add.image(0, -10, item.key);
    const scale = Math.min(50 / img.width, 50 / img.height);
    img.setScale(scale);
    const label = this.add.text(0, 24, item.label, {
      fontFamily: FONTS.body, fontSize: '10px', color: '#c7d1ec', wordWrap: { width: 80 }, align: 'center',
    }).setOrigin(0.5);
    const settled = this.add.container(slot.x, slot.y, [img, label]).setAlpha(0);
    this.slotsContainer.add(settled);
    settled.setData('itemKey', item.key);
    this.bagItems.set(idx, settled);

    const flying = this.add.image(src.x, src.y, item.key).setDepth(900);
    const flyScale = Math.min(70 / flying.width, 70 / flying.height);
    flying.setScale(flyScale);

    this.animateStudentGrab();

    const handX = this.studentImg ? this.studentImg.x - 8 : (src.x + targetX) / 2;
    const handY = this.studentImg ? this.studentImg.y - 80 : Math.min(src.y, targetY) - 60;

    const apex1X = (src.x + handX) / 2;
    const apex1Y = Math.min(src.y, handY) - 60;
    const curve1 = new Phaser.Curves.QuadraticBezier(
      new Phaser.Math.Vector2(src.x, src.y),
      new Phaser.Math.Vector2(apex1X, apex1Y),
      new Phaser.Math.Vector2(handX, handY),
    );

    const apex2X = (handX + targetX) / 2;
    const apex2Y = Math.min(handY, targetY) - 70;
    const curve2 = new Phaser.Curves.QuadraticBezier(
      new Phaser.Math.Vector2(handX, handY),
      new Phaser.Math.Vector2(apex2X, apex2Y),
      new Phaser.Math.Vector2(targetX, targetY),
    );

    const t1 = { t: 0 };
    const t2 = { t: 0 };

    this.tweens.add({
      targets: t1, t: 1, duration: 320, ease: 'Sine.easeInOut',
      onUpdate: () => {
        const p = curve1.getPoint(t1.t);
        flying.setPosition(p.x, p.y);
        flying.setRotation(t1.t * 0.4);
      },
      onComplete: () => {
        this.tweens.add({ targets: flying, scale: flyScale * 1.15, duration: 110, yoyo: true });
        this.time.delayedCall(220, () => {
          this.tweens.add({
            targets: t2, t: 1, duration: 360, ease: 'Quad.easeIn',
            onUpdate: () => {
              const p = curve2.getPoint(t2.t);
              flying.setPosition(p.x, p.y);
              flying.setRotation(0.4 + t2.t * 0.4);
              const s = flyScale * (1 - t2.t * 0.35);
              flying.setScale(s);
            },
            onComplete: () => {
              flying.destroy();
              this.spawnDust(targetX, targetY);
              settled.setAlpha(1).setScale(1.15);
              this.tweens.add({
                targets: settled, scaleX: 1, scaleY: 1,
                y: { from: slot.y - 8, to: slot.y },
                duration: 280, ease: 'Bounce.easeOut',
              });
            },
          });
        });
      },
    });
  }

  private spawnDust(x: number, y: number): void {
    if (this.textures.exists('spr_bag_dust_puff')) {
      const puff = this.add.image(x, y, 'spr_bag_dust_puff').setDepth(950).setAlpha(0).setScale(0.4);
      const ratio = (puff.width || 1) / (puff.height || 1);
      const sz = 80;
      puff.setDisplaySize(sz * ratio, sz);
      this.tweens.add({
        targets: puff, alpha: { from: 0.85, to: 0 }, scale: 1.4,
        duration: 420, ease: 'Quad.easeOut', onComplete: () => puff.destroy(),
      });
    } else {
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const dot = this.add.circle(x, y, 5, 0xc7d1ec, 0.85).setDepth(950);
        this.tweens.add({
          targets: dot, x: x + Math.cos(ang) * 30, y: y + Math.sin(ang) * 22,
          alpha: 0, duration: 360, ease: 'Quad.easeOut', onComplete: () => dot.destroy(),
        });
      }
    }
  }

  private playZipperClose(): void {
    if (!this.textures.exists('spr_bag_zipper_pull')) return;
    const startX = this.bagCenter.x - 100;
    const endX = this.bagCenter.x + 100;
    const y = this.bagCenter.y - 188;
    const zip = this.add.image(startX, y, 'spr_bag_zipper_pull').setDepth(905);
    const ratio = (zip.width || 1) / (zip.height || 1);
    zip.setDisplaySize(28 * ratio, 28);
    this.tweens.add({
      targets: zip, x: endX, duration: 700, ease: 'Sine.easeInOut',
      onComplete: () => {
        this.tweens.add({ targets: zip, alpha: 0, duration: 260, delay: 200, onComplete: () => zip.destroy() });
      },
    });
  }

  private findFirstEmptySlot(): number {
    for (let i = 0; i < this.bagSlots.length; i++) {
      if (!this.bagItems.has(i)) return i;
    }
    return -1;
  }

  // ── GRAB button ───────────────────────────────────────────────────────────

  private makeGrabButton(x: number, y: number, w: number, h: number, onClick: () => void): Phaser.GameObjects.Container {
    const bg = this.add.rectangle(0, 0, w, h, COLORS.accent).setStrokeStyle(3, COLORS.accentDeep);
    const text = this.add.text(0, -2, 'GRAB!', {
      fontFamily: FONTS.body, fontSize: '26px', color: '#1a2540', fontStyle: 'bold',
    }).setOrigin(0.5);
    const hint = this.add.text(0, 22, '(Space / Enter)', {
      fontFamily: FONTS.body, fontSize: '11px', color: '#1a2540',
    }).setOrigin(0.5);
    const c = this.add.container(x, y, [bg, text, hint]).setSize(w, h).setDepth(50);
    c.setInteractive(new Phaser.Geom.Rectangle(-w / 2, -h / 2, w, h), Phaser.Geom.Rectangle.Contains);
    c.on('pointerover', () => { bg.setScale(1.04); text.setScale(1.04); });
    c.on('pointerout', () => { bg.setScale(1); text.setScale(1); });
    c.on('pointerdown', () => { bg.setScale(0.96); text.setScale(0.96); });
    c.on('pointerup', () => {
      bg.setScale(1.04); text.setScale(1.04);
      onClick();
    });
    return c;
  }

  private finish(): void {
    const parent = this.scene.get(this.parentScene);
    parent.events.emit('minigame:done');
    this.scene.stop();
  }
}
