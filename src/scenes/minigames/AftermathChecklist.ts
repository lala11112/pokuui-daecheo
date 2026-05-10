import Phaser from 'phaser';
import { COLORS, FONTS, GAME_HEIGHT, GAME_WIDTH } from '@/config';
import { playSfx } from '@/utils/audio';

interface Task {
  id: string;
  text: string;
  /** Lower = should come earlier */
  correctOrder: number;
  rationale: string;
}

const TASKS: Task[] = [
  { id: 'breaker', text: '두꺼비집(누전차단기) 내리기', correctOrder: 1, rationale: '감전이 가장 먼저 막아야 할 위험. 물과 전기가 만나면 치명적.' },
  { id: 'gas', text: '가스 밸브 잠그기', correctOrder: 2, rationale: '폭발·중독 위험을 차단.' },
  { id: 'photo', text: '피해 부분 사진 찍기', correctOrder: 3, rationale: '안전 확보 후, 보험·복구를 위해 기록.' },
  { id: 'ventilate', text: '환기·배수, 곰팡이 차단', correctOrder: 4, rationale: '습기를 빨리 빼야 곰팡이·세균이 안 자란다.' },
  { id: 'check_water', text: '식수·수돗물 안전 확인', correctOrder: 5, rationale: '오염 가능성 → 끓이거나 생수 사용.' },
  { id: 'report', text: '안전신문고로 시설 파손 신고', correctOrder: 6, rationale: '도로·시설 파손은 다음 사고를 막기 위해 공유.' },
];

interface SceneData { parent?: string; }

export class AftermathChecklist extends Phaser.Scene {
  private parentScene = 'Chapter';
  private order: Task[] = [];
  private placed: Task[] = [];
  private placedContainers: Phaser.GameObjects.Container[] = [];
  private poolContainers: Phaser.GameObjects.Container[] = [];
  private feedbackText!: Phaser.GameObjects.Text;

  constructor() {
    super('AftermathChecklist');
  }

  init(data: SceneData): void {
    this.parentScene = data?.parent ?? 'Chapter';
    this.order = Phaser.Utils.Array.Shuffle([...TASKS]);
    this.placed = [];
    this.placedContainers = [];
    this.poolContainers = [];
  }

  create(): void {
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x0b101e, 0.94).setInteractive();
    this.add.text(GAME_WIDTH / 2, 36, '비 그친 뒤, 무엇부터 할까?', {
      fontFamily: FONTS.display, fontSize: '28px', color: '#ffd166', fontStyle: 'bold',
    }).setOrigin(0.5);
    this.add.text(GAME_WIDTH / 2, 72, '아래 항목들을 위쪽 순서 칸에 *우선순위 순으로* 클릭해 채워보세요.', {
      fontFamily: FONTS.body, fontSize: '13px', color: '#c7d1ec',
      wordWrap: { width: 900 }, align: 'center',
    }).setOrigin(0.5);

    // Slots area (top)
    this.drawSlots();
    // Pool area (bottom)
    this.drawPool();

    this.feedbackText = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT - 100, '', {
      fontFamily: FONTS.body, fontSize: '14px', color: '#c7d1ec', wordWrap: { width: GAME_WIDTH - 200 }, align: 'center',
    }).setOrigin(0.5);

    this.makeButton(GAME_WIDTH / 2 - 130, GAME_HEIGHT - 50, 220, 44, '확정', () => this.confirm());
    this.makeButton(GAME_WIDTH / 2 + 140, GAME_HEIGHT - 50, 220, 44, '되돌리기', () => this.reset(), 0x40455c, '#f5f7ff');
  }

  private drawSlots(): void {
    const startY = 110;
    const slotW = 540;
    const slotH = 38;
    const x = GAME_WIDTH / 2;
    for (let i = 0; i < TASKS.length; i++) {
      const y = startY + i * (slotH + 6);
      this.add.rectangle(x, y, slotW, slotH, COLORS.panel, 0.8).setStrokeStyle(1, COLORS.inkMuted);
      this.add.text(x - slotW / 2 + 12, y, `${i + 1}.`, {
        fontFamily: FONTS.body, fontSize: '13px', color: '#ffd166', fontStyle: 'bold',
      }).setOrigin(0, 0.5);
    }
  }

  private drawPool(): void {
    const startY = 430;
    const w = 340, h = 40, gap = 8;
    const cols = 3;
    this.order.forEach((task, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = 60 + col * (w + 16) + w / 2;
      const y = startY + row * (h + gap);
      const bg = this.add.rectangle(0, 0, w, h, COLORS.panelLight, 0.95).setStrokeStyle(1, COLORS.inkMuted);
      const txt = this.add.text(0, 0, task.text, {
        fontFamily: FONTS.body, fontSize: '13px', color: '#f5f7ff', wordWrap: { width: w - 16 },
      }).setOrigin(0.5);
      const c = this.add.container(x, y, [bg, txt]).setSize(w, h);
      c.setData('task', task);
      c.setInteractive(new Phaser.Geom.Rectangle(-w / 2, -h / 2, w, h), Phaser.Geom.Rectangle.Contains);
      c.on('pointerover', () => bg.setStrokeStyle(2, COLORS.accent));
      c.on('pointerout', () => bg.setStrokeStyle(1, COLORS.inkMuted));
      c.on('pointerup', () => this.placeFromPool(c, task));
      this.poolContainers.push(c);
    });
  }

  private placeFromPool(poolC: Phaser.GameObjects.Container, task: Task): void {
    if (this.placed.length >= TASKS.length) return;
    if (this.placed.includes(task)) return;
    this.placed.push(task);
    poolC.setVisible(false);
    const idx = this.placed.length - 1;
    const slotW = 540, slotH = 38;
    const x = GAME_WIDTH / 2;
    const startY = 110;
    const y = startY + idx * (slotH + 6);
    const bg = this.add.rectangle(0, 0, slotW - 50, slotH - 4, COLORS.accent, 0.85).setStrokeStyle(1, COLORS.accentDeep);
    const txt = this.add.text(0, 0, task.text, {
      fontFamily: FONTS.body, fontSize: '13px', color: '#1a2540', fontStyle: 'bold',
    }).setOrigin(0.5);
    const c = this.add.container(x + 20, y, [bg, txt]).setSize(slotW - 50, slotH - 4);
    c.setInteractive(new Phaser.Geom.Rectangle(-(slotW - 50) / 2, -(slotH - 4) / 2, slotW - 50, slotH - 4), Phaser.Geom.Rectangle.Contains);
    c.on('pointerup', () => this.takeBack(c, task, poolC));
    this.placedContainers.push(c);
    playSfx(this, 'sfx_card_get', 0.5);
  }

  private takeBack(placedC: Phaser.GameObjects.Container, task: Task, poolC: Phaser.GameObjects.Container): void {
    // Only allow taking back the *last* placed item to keep ordering simple
    if (this.placed[this.placed.length - 1] !== task) {
      this.feedbackText.setText('마지막에 넣은 항목부터 빼야 순서가 흐트러지지 않아.').setColor('#ffd166');
      return;
    }
    this.placed.pop();
    placedC.destroy();
    this.placedContainers.pop();
    poolC.setVisible(true);
    playSfx(this, 'sfx_click');
  }

  private reset(): void {
    for (const c of this.placedContainers) c.destroy();
    this.placedContainers = [];
    this.placed = [];
    for (const c of this.poolContainers) c.setVisible(true);
    this.feedbackText.setText('');
  }

  private confirm(): void {
    if (this.placed.length !== TASKS.length) {
      this.feedbackText.setText('아직 비어있는 자리가 있어.').setColor('#ffd166');
      return;
    }
    let firstWrong: Task | null = null;
    for (let i = 0; i < this.placed.length; i++) {
      if (this.placed[i].correctOrder !== i + 1) {
        firstWrong = this.placed[i];
        break;
      }
    }
    if (!firstWrong) {
      this.feedbackText.setText('완벽한 순서야 — 너의 행동을 재현해볼게.').setColor('#06d6a0');
      playSfx(this, 'sfx_correct');
      this.time.delayedCall(900, () => this.playReplay());
    } else {
      // Reveal which one is misplaced and why the right one should be there
      const correctAtThisSpot = TASKS.find((t) => t.correctOrder === this.placed.indexOf(firstWrong!) + 1);
      this.feedbackText.setText(
        `"${firstWrong.text}"는 더 뒤에 — ${correctAtThisSpot ? '"' + correctAtThisSpot.text + '"가 먼저야. ' : ''}${correctAtThisSpot?.rationale ?? ''}`,
      ).setColor('#ef476f');
      playSfx(this, 'sfx_wrong');
    }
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

  /**
   * Replay sequence: dim the puzzle UI, fly in a "home" stage, walk a student
   * across action stations in the order the player chose. Each station shows
   * its sprite + label + a small student bob, then fades.
   */
  private async playReplay(): Promise<void> {
    // Fade existing UI
    const fadeTargets = [
      ...this.placedContainers,
      ...this.poolContainers,
    ];
    for (const c of fadeTargets) {
      this.tweens.add({ targets: c, alpha: 0.15, duration: 280 });
    }

    // Replay stage panel — a horizontal scene above the existing layout
    const stageY = 100;
    const stageH = 380;
    const stageW = GAME_WIDTH - 80;
    const stageX = (GAME_WIDTH - stageW) / 2;
    const stage = this.add.rectangle(GAME_WIDTH / 2, stageY + stageH / 2, stageW, stageH, 0x101a2c, 0.97)
      .setStrokeStyle(2, COLORS.accent).setDepth(100).setAlpha(0);
    this.tweens.add({ targets: stage, alpha: 1, duration: 320 });

    const heading = this.add.text(GAME_WIDTH / 2, stageY + 24, '재현 — 너의 순서대로', {
      fontFamily: FONTS.body, fontSize: '15px', color: '#ffd166', fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(101).setAlpha(0);
    this.tweens.add({ targets: heading, alpha: 1, duration: 320 });

    // Floor line for visual grounding
    const floorY = stageY + stageH - 70;
    this.add.rectangle(GAME_WIDTH / 2, floorY, stageW - 40, 2, 0x40455c).setDepth(100).setAlpha(0.6);

    // Student walks across this stage
    const startX = stageX + 60;
    const studentKey = this.textures.exists('char_student_normal') ? 'char_student_normal' : '';
    let student: Phaser.GameObjects.Image | Phaser.GameObjects.Container;
    if (studentKey) {
      const img = this.add.image(startX, floorY, studentKey).setOrigin(0.5, 1).setDepth(102);
      const ratio = (img.width || 1) / (img.height || 1);
      img.setDisplaySize(140 * ratio, 140);
      student = img;
    } else {
      // Fallback stick figure
      const c = this.add.container(startX, floorY).setDepth(102);
      const head = this.add.circle(0, -110, 16, 0xffd166);
      const body = this.add.rectangle(0, -60, 30, 80, 0xffd166);
      c.add([body, head]);
      student = c;
    }

    // Action positions across the stage, with sprite + emoji-label
    interface Station { id: string; x: number; sprite?: string; emoji: string; label: string; }
    const cols = TASKS.length;
    const stationY = floorY - 60;
    const usableW = stageW - 200;
    const stations: Station[] = TASKS.map((t, i) => {
      const x = stageX + 130 + (i / Math.max(1, cols - 1)) * usableW;
      switch (t.id) {
        case 'breaker':     return { id: t.id, x, sprite: 'spr_home_breaker_box',  emoji: '⚡', label: '두꺼비집' };
        case 'gas':         return { id: t.id, x, sprite: 'spr_home_gas_valve',    emoji: '🔥', label: '가스 잠금' };
        case 'photo':       return { id: t.id, x,                                  emoji: '📷', label: '피해 기록' };
        case 'ventilate':   return { id: t.id, x, sprite: 'spr_home_window_vent',  emoji: '🪟', label: '환기' };
        case 'check_water': return { id: t.id, x, sprite: 'spr_home_faucet',       emoji: '💧', label: '식수 점검' };
        case 'report':      return { id: t.id, x,                                  emoji: '📱', label: '안전신문고' };
        default:            return { id: t.id, x,                                  emoji: '✓', label: t.text };
      }
    });

    // Lay out faint placeholder marks at each station (dimmed) so the player sees
    // where the student will go next.
    for (const s of stations) {
      const dot = this.add.circle(s.x, floorY, 4, 0x8aa0d0, 0.5).setDepth(101);
      void dot;
    }

    // Walk through user's chosen order
    for (let i = 0; i < this.placed.length; i++) {
      const task = this.placed[i];
      const station = stations.find((s) => s.id === task.id);
      if (!station) continue;

      // Walk over (with bobbing during walk)
      await this.walkStudentTo(student, station.x);

      // Show action sprite and/or emoji + label
      const items: Phaser.GameObjects.GameObject[] = [];
      if (station.sprite && this.textures.exists(station.sprite)) {
        const ico = this.add.image(station.x, stationY, station.sprite).setDepth(103).setAlpha(0).setScale(0.4);
        const r = (ico.width || 1) / (ico.height || 1);
        ico.setDisplaySize(70 * r, 70);
        // Re-apply scale 0.4 after setDisplaySize sets scale → store full scale and start at 0.4 of that
        const fullSx = ico.scaleX, fullSy = ico.scaleY;
        ico.setScale(fullSx * 0.4, fullSy * 0.4);
        this.tweens.add({
          targets: ico, alpha: 1, scaleX: fullSx, scaleY: fullSy,
          duration: 280, ease: 'Back.easeOut',
        });
        items.push(ico);
      } else {
        const t = this.add.text(station.x, stationY, station.emoji, {
          fontFamily: FONTS.body, fontSize: '54px', color: '#ffd166',
        }).setOrigin(0.5).setDepth(103).setAlpha(0).setScale(0.4);
        this.tweens.add({ targets: t, alpha: 1, scale: 1, duration: 280, ease: 'Back.easeOut' });
        items.push(t);
      }
      const label = this.add.text(station.x, stationY + 50, `${i + 1}. ${station.label}`, {
        fontFamily: FONTS.body, fontSize: '13px', color: '#ffd166', fontStyle: 'bold',
        backgroundColor: '#0e1424', padding: { left: 8, right: 8, top: 4, bottom: 4 },
      }).setOrigin(0.5).setDepth(104).setAlpha(0);
      this.tweens.add({ targets: label, alpha: 1, duration: 200 });
      items.push(label);

      // Student bobs/nods to "perform" action
      this.studentBob(student);
      playSfx(this, 'sfx_card_get', 0.5);

      await this.sleep(750);

      // Fade items out
      for (const it of items) {
        this.tweens.add({ targets: it, alpha: 0, duration: 240, onComplete: () => it.destroy() });
      }
      await this.sleep(260);
    }

    // Final cheer
    const done = this.add.text(GAME_WIDTH / 2, floorY - 130, '✓ 모두 완료', {
      fontFamily: FONTS.display, fontSize: '28px', color: '#06d6a0', fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(105).setAlpha(0).setScale(0.7);
    this.tweens.add({ targets: done, alpha: 1, scale: 1.05, duration: 360, ease: 'Back.easeOut' });
    playSfx(this, 'sfx_chapter_clear');

    await this.sleep(1100);
    this.finish();
  }

  /** Tween student to x with a small step-bob to suggest walking. */
  private walkStudentTo(student: Phaser.GameObjects.GameObject, targetX: number): Promise<void> {
    const t = student as unknown as { x: number; y: number };
    const startX = t.x;
    const distance = Math.abs(targetX - startX);
    if (distance < 4) return Promise.resolve();
    const duration = Math.min(900, Math.max(420, distance * 1.6));
    const baseY = t.y;
    return new Promise<void>((resolve) => {
      this.tweens.add({
        targets: student, x: targetX, duration, ease: 'Sine.easeInOut',
        onComplete: () => {
          // Snap y back in case bob was mid-cycle
          (student as unknown as { y: number }).y = baseY;
          resolve();
        },
      });
      // Walk-cycle bob — runs alongside the move
      this.tweens.add({
        targets: student, y: baseY - 4, duration: 200, yoyo: true,
        repeat: Math.ceil(duration / 400),
        ease: 'Sine.easeInOut',
      });
    });
  }

  private studentBob(student: Phaser.GameObjects.GameObject): void {
    this.tweens.add({
      targets: student, y: (student as unknown as { y: number }).y - 6,
      duration: 130, yoyo: true, repeat: 2,
    });
  }

  private sleep(ms: number): Promise<void> {
    return new Promise<void>((r) => this.time.delayedCall(ms, r));
  }

  private finish(): void {
    const parent = this.scene.get(this.parentScene);
    parent.events.emit('minigame:done');
    this.scene.stop();
  }
}
