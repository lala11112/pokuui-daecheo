import type { ChapterScript } from './index';

export const chapter4: ChapterScript = {
  id: 'chapter4',
  title: '4장 · 집이 잠긴다',
  bgm: 'bgm_crisis',
  steps: [
    { type: 'bg', key: 'bg_balcony_rain', fade: 500 },
    { type: 'rain', intensity: 'heavy' },
    { type: 'sfx', key: 'sfx_water_rising', volume: 0.6 },
    { type: 'portrait', who: 'student', emotion: 'worried', side: 'right', action: 'show' },
    { type: 'say', who: 'student', text: '발목까지 물이… 1층까지 차오르고 있어요.' },
    { type: 'portrait', who: 'ubi', emotion: 'pointing', side: 'left', action: 'show' },
    { type: 'say', who: 'ubi', text: '먼저 *전기*야. 두꺼비집(누전차단기) 내리고, 가스 밸브 잠가. 신발은 마른 운동화.' },
    { type: 'say', who: 'ubi', text: '문이 안 열리면 절대 무리하지 말고, 더 높은 층으로 — 옥상 말고 2~3층이 가장 안전해.', emotion: 'normal' },
    { type: 'say', who: 'ubi', text: '이제 119에 신고할 거야. 무엇을 어떻게 말해야 할까?', emotion: 'pointing' },

    { type: 'minigame', id: 'Call119Game' },

    { type: 'say', who: 'ubi', text: '*위치(주소·동·호수)·상황(침수 깊이·고립 여부)·인원·필요한 것* — 이 네 가지가 핵심이야.', emotion: 'normal' },
    { type: 'say', who: 'ubi', text: '말이 잘 안 나오면 호루라기를 짧게 세 번씩 불어. 구조대가 위치를 잡아.', emotion: 'pointing' },

    { type: 'card', id: 'card_ch4', title: '신고는 4가지로', body: '① 위치(주소·층) ② 상황(침수 깊이·전기·가스) ③ 인원(연령·환자) ④ 필요한 것(구조·이송). 통화가 어려우면 119 문자, 호루라기 3회 반복.', source: '국민재난안전포털 · 119 신고 요령' },
  ],
};
