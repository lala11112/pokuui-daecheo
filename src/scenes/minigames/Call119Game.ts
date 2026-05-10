import Phaser from 'phaser';
import { COLORS, FONTS, GAME_HEIGHT, GAME_WIDTH } from '@/config';
import { playSfx } from '@/utils/audio';

interface InfoOption {
  id: string;
  category: '위치' | '상황' | '인원' | '필요한 것' | '잡음';
  text: string;
  isHelpful: boolean;
}

const OPTIONS: InfoOption[] = [
  { id: 'addr', category: '위치', text: '서울시 ○○구 ○○로 12, 3동 502호', isHelpful: true },
  { id: 'floor', category: '위치', text: '아파트 5층, 베란다 쪽', isHelpful: true },
  { id: 'depth', category: '상황', text: '1층까지 침수, 무릎 높이까지 차오름', isHelpful: true },
  { id: 'power', category: '상황', text: '정전됐고 가스 밸브는 잠갔음', isHelpful: true },
  { id: 'people', category: '인원', text: '집에 4명. 할머니(78세) 거동 불편', isHelpful: true },
  { id: 'need', category: '필요한 것', text: '구조 보트나 사다리, 할머니 이송 필요', isHelpful: true },
  { id: 'panic', category: '잡음', text: '엄마아아 어떡해 살려주세요!!', isHelpful: false },
  { id: 'know', category: '잡음', text: '여기 우리 동네인 거 아시죠?', isHelpful: false },
  { id: 'snack', category: '잡음', text: '간식이 다 떨어졌어요', isHelpful: false },
];

const TARGET_CATEGORIES: ReadonlyArray<InfoOption['category']> = ['위치', '상황', '인원', '필요한 것'];

interface SceneData { parent?: string; }

export class Call119Game extends Phaser.Scene {
  private parentScene = 'Chapter';
  private chosen = new Set<string>();
  private feedbackText!: Phaser.GameObjects.Text;
  private chosenContainer!: Phaser.GameObjects.Container;
  private chosenLabels: Phaser.GameObjects.Text[] = [];

  constructor() {
    super('Call119Game');
  }

  init(data: SceneData): void {
    this.parentScene = data?.parent ?? 'Chapter';
    this.chosen.clear();
    this.chosenLabels = [];
  }

  create(): void {
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x0b101e, 0.94).setInteractive();
    this.add.text(GAME_WIDTH / 2, 36, '119에 어떻게 말할까?', {
      fontFamily: FONTS.display, fontSize: '28px', color: '#ffd166', fontStyle: 'bold',
    }).setOrigin(0.5);
    this.add.text(GAME_WIDTH / 2, 70, '4가지 정보(위치·상황·인원·필요한 것)를 골라 신고문을 완성하세요.', {
      fontFamily: FONTS.body, fontSize: '14px', color: '#c7d1ec',
      wordWrap: { width: 900 }, align: 'center',
    }).setOrigin(0.5);

    // Phone panel
    const phoneX = GAME_WIDTH - 260;
    const phoneY = 120;
    const pw = 240, ph = 480;
    this.add.rectangle(phoneX + pw / 2, phoneY + ph / 2, pw, ph, COLORS.panel, 0.95).setStrokeStyle(2, COLORS.accent);
    this.add.text(phoneX + pw / 2, phoneY + 18, '📞 119 통화 중', {
      fontFamily: FONTS.body, fontSize: '14px', color: '#06d6a0', fontStyle: 'bold',
    }).setOrigin(0.5);
    this.add.text(phoneX + pw / 2, phoneY + 44, '전달한 정보:', {
      fontFamily: FONTS.body, fontSize: '12px', color: '#c7d1ec',
    }).setOrigin(0.5);

    this.chosenContainer = this.add.container(phoneX + 16, phoneY + 70);

    // Option grid (left/middle)
    const cols = 2;
    const cellW = 360, cellH = 70, gap = 10;
    const startX = 70;
    const startY = 110;
    OPTIONS.forEach((opt, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = startX + col * (cellW + gap);
      const y = startY + row * (cellH + gap);
      this.makeOptionRow(x, y, cellW, cellH, opt);
    });

    this.feedbackText = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT - 90, '', {
      fontFamily: FONTS.body, fontSize: '14px', color: '#c7d1ec', wordWrap: { width: GAME_WIDTH - 200 }, align: 'center',
    }).setOrigin(0.5);

    this.makeButton(GAME_WIDTH / 2, GAME_HEIGHT - 40, 220, 44, '신고 완료', () => this.tryFinish());
  }

  private makeOptionRow(x: number, y: number, w: number, h: number, opt: InfoOption): void {
    const bg = this.add.rectangle(x, y, w, h, COLORS.panel, 0.85).setStrokeStyle(1, COLORS.inkMuted).setOrigin(0, 0);
    // Category label removed — player must judge each line by content alone.
    const txt = this.add.text(x + 14, y + h / 2, opt.text, {
      fontFamily: FONTS.body, fontSize: '14px', color: '#f5f7ff', wordWrap: { width: w - 28 },
    }).setOrigin(0, 0.5);
    void txt;

    bg.setInteractive({ useHandCursor: true });
    bg.on('pointerover', () => bg.setStrokeStyle(2, COLORS.accent));
    bg.on('pointerout', () => bg.setStrokeStyle(this.chosen.has(opt.id) ? 2 : 1, this.chosen.has(opt.id) ? COLORS.good : COLORS.inkMuted));
    bg.on('pointerup', () => this.toggle(opt, bg));
  }

  private toggle(opt: InfoOption, bg: Phaser.GameObjects.Rectangle): void {
    if (this.chosen.has(opt.id)) {
      this.chosen.delete(opt.id);
      bg.setStrokeStyle(1, COLORS.inkMuted);
      playSfx(this, 'sfx_click');
    } else {
      this.chosen.add(opt.id);
      bg.setStrokeStyle(2, COLORS.good);
      playSfx(this, 'sfx_select');
    }
    this.refreshChosenList();
  }

  private refreshChosenList(): void {
    for (const t of this.chosenLabels) t.destroy();
    this.chosenLabels = [];
    let dy = 0;
    OPTIONS.filter((o) => this.chosen.has(o.id)).forEach((o) => {
      const t = this.add.text(0, dy, `• ${o.text}`, {
        fontFamily: FONTS.body, fontSize: '11px', color: '#c7d1ec',
        wordWrap: { width: 210 },
      });
      this.chosenContainer.add(t);
      this.chosenLabels.push(t);
      dy += t.height + 4;
    });
  }

  private tryFinish(): void {
    const chosenOpts = OPTIONS.filter((o) => this.chosen.has(o.id));
    const noise = chosenOpts.filter((o) => !o.isHelpful);
    if (noise.length > 0) {
      this.feedbackText.setText(`"${noise[0].text}" — 이건 구조에 도움 안 돼. 침착하게 *사실*만.`);
      this.feedbackText.setColor('#ef476f');
      playSfx(this, 'sfx_wrong');
      return;
    }
    const covered = new Set(chosenOpts.map((o) => o.category));
    const missing = TARGET_CATEGORIES.filter((c) => !covered.has(c));
    if (missing.length > 0) {
      this.feedbackText.setText(`아직 빠진 정보: ${missing.join(', ')}.`);
      this.feedbackText.setColor('#ffd166');
      playSfx(this, 'sfx_wrong');
      return;
    }
    this.feedbackText.setText('완벽한 신고였어. 구조대가 출동했어.');
    this.feedbackText.setColor('#06d6a0');
    playSfx(this, 'sfx_correct');
    playSfx(this, 'sfx_siren', 0.5);
    this.time.delayedCall(1400, () => this.finish());
  }

  private makeButton(x: number, y: number, w: number, h: number, label: string, onClick: () => void): Phaser.GameObjects.Container {
    const bg = this.add.rectangle(0, 0, w, h, COLORS.accent).setStrokeStyle(2, COLORS.accentDeep);
    const text = this.add.text(0, 0, label, {
      fontFamily: FONTS.body, fontSize: '17px', color: '#1a2540', fontStyle: 'bold',
    }).setOrigin(0.5);
    const c = this.add.container(x, y, [bg, text]).setSize(w, h);
    c.setInteractive(new Phaser.Geom.Rectangle(-w / 2, -h / 2, w, h), Phaser.Geom.Rectangle.Contains);
    c.on('pointerup', () => onClick());
    return c;
  }

  private finish(): void {
    const parent = this.scene.get(this.parentScene);
    parent.events.emit('minigame:done');
    this.scene.stop();
  }
}
