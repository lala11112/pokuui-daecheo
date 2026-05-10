import Phaser from 'phaser';
import { COLORS, FONTS, GAME_HEIGHT, GAME_WIDTH } from '@/config';
import { playBgm, playSfx } from '@/utils/audio';

type Location = 'home_basement' | 'home_apartment' | 'street' | 'mountain' | 'underpass';
type TimeOfDay = 'day' | 'night';

const LOCATION_LABELS: Record<Location, string> = {
  home_basement: '반지하·1층',
  home_apartment: '아파트 5층',
  street: '거리·하굣길',
  mountain: '산·언덕',
  underpass: '지하차도(차 안)',
};

interface Recommendation {
  emoji: string;
  headline: string;
  bullets: string[];
  tone: 'good' | 'warn' | 'danger';
}

function recommend(rainMm: number, location: Location, time: TimeOfDay): Recommendation {
  const isHeavy = rainMm >= 50;
  const isExtreme = rainMm >= 80;

  if (location === 'underpass') {
    if (rainMm < 20) return { emoji: '🚗', headline: '빠르게 통과 후 우회로 확보', bullets: ['이미 지나갈 거면 빠르게', '되돌릴 수 있다면 우회'], tone: 'warn' };
    return {
      emoji: '⛔', headline: '지하차도는 즉시 빠져나오기',
      bullets: [
        '시동 *끄고 키 두고* 차에서 내려 고지대로',
        '문이 안 열리면 헤드레스트로 유리 *모서리* 깨기',
        '120%의 속도로 — 30cm면 문 안 열림',
      ],
      tone: 'danger',
    };
  }

  if (location === 'home_basement') {
    if (isExtreme) return {
      emoji: '🆘', headline: '*즉시* 위층으로 대피', bullets: [
        '두꺼비집 내리기, 가스 잠그기',
        '문이 안 열리면 119, 호루라기 3회',
        '귀중품은 두고 사람부터',
      ], tone: 'danger',
    };
    if (isHeavy) return {
      emoji: '⚠️', headline: '대피 준비 — 짐 빼놓고 출입 확인',
      bullets: ['신발은 마른 운동화', '비상가방 현관 가까이', '이웃과 연락 유지'],
      tone: 'warn',
    };
    return {
      emoji: '🏠', headline: '평소대로, 다만 모니터링',
      bullets: ['배수구 청소', '지하 콘센트 위치 점검', '날씨 알림 ON'],
      tone: 'good',
    };
  }

  if (location === 'home_apartment') {
    if (isExtreme) return {
      emoji: '🏢', headline: '집 안에 있고 베란다 멀리',
      bullets: ['창문 닫기', '엘리베이터 사용 X', '정전 대비 손전등·보조배터리'],
      tone: 'warn',
    };
    return {
      emoji: '🏠', headline: '집 안 머무르기 권장',
      bullets: ['외출 자제', '하수구 역류 시 즉시 위층으로'],
      tone: 'good',
    };
  }

  if (location === 'street') {
    if (isExtreme) return {
      emoji: '🚷', headline: '이동 *중단*, 가까운 건물 2층 이상으로',
      bullets: ['하천변·저지대 접근 X', '맨홀 주변 X', '우산 대신 비옷, 양손 자유'],
      tone: 'danger',
    };
    if (isHeavy) return {
      emoji: '🌧️', headline: '고지대 우회로로 *천천히*',
      bullets: ['지하차도·하천변 피하기', '도로 표시가 안 보이면 멈추기', '미끄러운 길 주의'],
      tone: 'warn',
    };
    return {
      emoji: '☔', headline: '평소처럼 이동 OK',
      bullets: ['우산·우의 챙기기', '교통 지연 가능성'],
      tone: 'good',
    };
  }

  // mountain
  if (rainMm >= 30) return {
    emoji: '⛰️', headline: '즉시 산에서 *반대 방향*으로 하산',
    bullets: [
      '산사태 징후: 갈라진 땅·솟구친 흙탕물·기울어진 나무',
      '계곡·하천 X, 능선보다 낮은 지대로',
      '낙뢰 시: 평지에 웅크려 머리 보호',
    ],
    tone: 'danger',
  };
  return { emoji: '⛰️', headline: '입산 자제', bullets: ['일기 예보 재확인', '계곡·하천 접근 X'], tone: 'warn' };
}

export class SandboxScene extends Phaser.Scene {
  private rainMm = 30;
  private location: Location = 'street';
  private timeOfDay: TimeOfDay = 'day';

  private rainText!: Phaser.GameObjects.Text;
  private locationText!: Phaser.GameObjects.Text;
  private timeText!: Phaser.GameObjects.Text;
  private rainKnob!: Phaser.GameObjects.Rectangle;
  private resultBox!: Phaser.GameObjects.Container;

  constructor() {
    super('Sandbox');
  }

  create(): void {
    this.cameras.main.setBackgroundColor(0x0e1424);
    playBgm(this, 'bgm_chapter', 600);

    this.add.text(GAME_WIDTH / 2, 50, '샌드박스 — 내 동네 폭우 시뮬레이터', {
      fontFamily: FONTS.display, fontSize: '32px', color: '#ffd166', fontStyle: 'bold',
    }).setOrigin(0.5);
    this.add.text(GAME_WIDTH / 2, 86, '강수량·위치·시간을 바꾸면 우비가 권장 행동을 알려줘요.', {
      fontFamily: FONTS.body, fontSize: '14px', color: '#c7d1ec',
    }).setOrigin(0.5);

    // Rain slider
    this.add.text(120, 150, '강수량 (mm/시간)', {
      fontFamily: FONTS.body, fontSize: '14px', color: '#c7d1ec',
    });
    this.rainText = this.add.text(GAME_WIDTH - 120, 150, '', {
      fontFamily: FONTS.body, fontSize: '14px', color: '#ffd166', fontStyle: 'bold',
    }).setOrigin(1, 0);

    const trackY = 190;
    const trackW = 800;
    const trackX = GAME_WIDTH / 2 - trackW / 2;
    this.add.rectangle(GAME_WIDTH / 2, trackY, trackW, 8, COLORS.panelLight).setStrokeStyle(1, COLORS.inkMuted);
    [0, 30, 50, 80, 100].forEach((mark) => {
      const x = trackX + (mark / 100) * trackW;
      this.add.rectangle(x, trackY, 2, 14, COLORS.inkMuted);
      this.add.text(x, trackY + 16, `${mark}`, { fontFamily: FONTS.body, fontSize: '11px', color: '#8aa0d0' }).setOrigin(0.5, 0);
    });
    this.add.text(trackX + (30 / 100) * trackW, trackY + 36, '주의', { fontFamily: FONTS.body, fontSize: '10px', color: '#ffd166' }).setOrigin(0.5, 0);
    this.add.text(trackX + (50 / 100) * trackW, trackY + 36, '경보', { fontFamily: FONTS.body, fontSize: '10px', color: '#ef476f' }).setOrigin(0.5, 0);
    this.add.text(trackX + (80 / 100) * trackW, trackY + 36, '극한', { fontFamily: FONTS.body, fontSize: '10px', color: '#ef476f' }).setOrigin(0.5, 0);

    this.rainKnob = this.add.rectangle(trackX + (this.rainMm / 100) * trackW, trackY, 26, 36, COLORS.accent).setStrokeStyle(2, COLORS.accentDeep);
    this.rainKnob.setInteractive({ draggable: true, useHandCursor: true });
    this.input.setDraggable(this.rainKnob);
    this.input.on('drag', (_p: Phaser.Input.Pointer, obj: Phaser.GameObjects.Rectangle, dragX: number) => {
      if (obj !== this.rainKnob) return;
      const x = Phaser.Math.Clamp(dragX, trackX, trackX + trackW);
      this.rainKnob.x = x;
      this.rainMm = Math.round(((x - trackX) / trackW) * 100);
      this.refresh();
    });

    // Location buttons (radio)
    this.add.text(120, 290, '위치', { fontFamily: FONTS.body, fontSize: '14px', color: '#c7d1ec' });
    const locs: Location[] = ['home_basement', 'home_apartment', 'street', 'mountain', 'underpass'];
    locs.forEach((loc, i) => {
      const x = 120 + i * 200;
      const y = 330;
      this.makeRadio(x, y, LOCATION_LABELS[loc], () => loc === this.location, () => {
        this.location = loc;
        this.refresh();
      });
    });
    this.locationText = this.add.text(0, 0, '', {}).setVisible(false);

    // Time buttons
    this.add.text(120, 390, '시간', { fontFamily: FONTS.body, fontSize: '14px', color: '#c7d1ec' });
    this.makeRadio(120, 430, '낮', () => this.timeOfDay === 'day', () => { this.timeOfDay = 'day'; this.refresh(); });
    this.makeRadio(280, 430, '밤', () => this.timeOfDay === 'night', () => { this.timeOfDay = 'night'; this.refresh(); });
    this.timeText = this.add.text(0, 0, '', {}).setVisible(false);

    // Result panel
    this.resultBox = this.add.container(GAME_WIDTH / 2, 580);
    const bg = this.add.rectangle(0, 0, 1080, 200, 0x10172a, 0.95).setStrokeStyle(2, COLORS.accent);
    const heading = this.add.text(0, -70, '', {
      fontFamily: FONTS.display, fontSize: '24px', color: '#ffd166', fontStyle: 'bold',
    }).setOrigin(0.5).setName('headline');
    const body = this.add.text(0, 10, '', {
      fontFamily: FONTS.body, fontSize: '15px', color: '#f5f7ff', wordWrap: { width: 1040 }, align: 'center', lineSpacing: 6,
    }).setOrigin(0.5).setName('body');
    this.resultBox.add([bg, heading, body]);

    // Done button
    const done = this.add.text(GAME_WIDTH - 28, GAME_HEIGHT - 28, '엔딩으로 →', {
      fontFamily: FONTS.body, fontSize: '15px', color: '#1a2540', backgroundColor: '#ffd166', fontStyle: 'bold',
      padding: { left: 14, right: 14, top: 9, bottom: 9 },
    }).setOrigin(1, 1).setInteractive({ useHandCursor: true });
    done.on('pointerup', () => {
      playSfx(this, 'sfx_click');
      this.scene.start('Ending');
    });
    const back = this.add.text(28, GAME_HEIGHT - 28, '← 메뉴', {
      fontFamily: FONTS.body, fontSize: '14px', color: '#c7d1ec', backgroundColor: '#1a2540',
      padding: { left: 12, right: 12, top: 8, bottom: 8 },
    }).setOrigin(0, 1).setInteractive({ useHandCursor: true });
    back.on('pointerup', () => {
      playSfx(this, 'sfx_click');
      this.scene.start('Title');
    });

    this.refresh();
  }

  private makeRadio(x: number, y: number, label: string, isOn: () => boolean, onPick: () => void): void {
    const w = 180, h = 40;
    const bg = this.add.rectangle(x, y, w, h, COLORS.panel, 0.9).setStrokeStyle(1, COLORS.inkMuted);
    const txt = this.add.text(x, y, label, {
      fontFamily: FONTS.body, fontSize: '13px', color: '#f5f7ff',
    }).setOrigin(0.5);
    const refresh = () => {
      const on = isOn();
      bg.setStrokeStyle(on ? 2 : 1, on ? COLORS.accent : COLORS.inkMuted);
      bg.setFillStyle(on ? COLORS.panelLight : COLORS.panel, 0.95);
      txt.setColor(on ? '#ffd166' : '#f5f7ff');
    };
    bg.setInteractive({ useHandCursor: true });
    txt.setInteractive({ useHandCursor: true });
    const handler = () => { onPick(); playSfx(this, 'sfx_click'); refresh(); this.refreshRadios(); };
    bg.on('pointerup', handler);
    txt.on('pointerup', handler);
    bg.setData('refresh', refresh);
    refresh();
  }

  private refreshRadios(): void {
    this.children.each((c) => {
      if ((c as any).getData && (c as any).getData('refresh')) {
        (c as any).getData('refresh')();
      }
      return true;
    });
  }

  private refresh(): void {
    this.rainText.setText(`${this.rainMm} mm/h`);
    const rec = recommend(this.rainMm, this.location, this.timeOfDay);
    const headline = this.resultBox.getByName('headline') as Phaser.GameObjects.Text;
    const body = this.resultBox.getByName('body') as Phaser.GameObjects.Text;
    headline.setText(`${rec.emoji}  ${rec.headline}`);
    headline.setColor(rec.tone === 'good' ? '#06d6a0' : rec.tone === 'warn' ? '#ffd166' : '#ef476f');
    body.setText(rec.bullets.map((b) => `• ${b}`).join('\n'));
  }
}
