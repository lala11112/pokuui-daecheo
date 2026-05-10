import type { ChapterScript } from './index';

export const chapter2: ChapterScript = {
  id: 'chapter2',
  title: '2장 · 하굣길의 선택',
  bgm: 'bgm_chapter',
  steps: [
    { type: 'bg', key: 'bg_school_exterior_rain', fade: 500 },
    { type: 'rain', intensity: 'heavy' },
    { type: 'portrait', who: 'student', emotion: 'worried', side: 'right', action: 'show' },
    { type: 'say', who: 'student', text: '학교 끝났는데 비가… 진짜 미친 듯이 쏟아지네.' },
    { type: 'portrait', who: 'ubi', emotion: 'normal', side: 'left', action: 'show' },
    { type: 'say', who: 'ubi', text: '집까지 어떻게 갈래? 우리 동네 지도, 한번 같이 보자.', emotion: 'pointing' },

    { type: 'minigame', id: 'RouteMapGame' },

    { type: 'say', who: 'ubi', text: '"가장 빠른 길"이 "가장 안전한 길"이 아닐 때가 많아.', emotion: 'pointing' },
    { type: 'say', who: 'ubi', text: '특히 *지하차도·하천변·저지대·맨홀 주변*은 시간당 50mm 넘는 비엔 절대 지나가지 마.', emotion: 'sad' },
    { type: 'say', who: 'ubi', text: '돌아가는 5분이 너의 다음 50년을 살려.', emotion: 'normal' },

    { type: 'card', id: 'card_ch2', title: '지름길의 함정', body: '폭우 중 이동은 *고지대 우회로*로. 지하차도·하천변·저지대·맨홀 주변은 피한다. 길이 안 보이면 이동을 멈추고 가까운 건물 2층 이상으로 대피.', source: '국민재난안전포털 · 호우 시 보행자 행동요령' },
  ],
};
