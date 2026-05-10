import type { ChapterScript } from './index';

export const chapter1: ChapterScript = {
  id: 'chapter1',
  title: '1장 · 예보가 떴다',
  bgm: 'bgm_chapter',
  steps: [
    { type: 'bg', key: 'bg_living_room', fade: 500 },
    { type: 'rain', intensity: 'off' },
    { type: 'sfx', key: 'sfx_notification' },
    { type: 'portrait', who: 'student', emotion: 'phone', side: 'right', action: 'show' },
    { type: 'say', who: 'student', text: '"호우 경보 — 오늘 밤부터 내일 새벽까지 시간당 80mm".' },
    { type: 'say', who: 'student', text: '음… 그럼 가방에 뭘 챙겨두지?' },
    { type: 'portrait', who: 'ubi', emotion: 'pointing', side: 'left', action: 'show' },
    { type: 'say', who: 'ubi', text: '좋은 질문이야. "비상가방"은 정전·고립·이동 모두에 쓸 수 있어야 해.' },
    { type: 'say', who: 'ubi', text: '아래 16개 물건 중에서 7개만 골라볼래? 잘못 고르면 내가 이유를 알려줄게.', emotion: 'normal' },

    { type: 'minigame', id: 'EmergencyKitGame' },

    { type: 'say', who: 'ubi', text: '잘했어. 비상가방의 핵심은 "사치품이 아니라 *실제로 쓸 것*"만 담는 거야.', emotion: 'happy' },
    { type: 'say', who: 'ubi', text: '손전등·보조배터리·호루라기·물·간식·서류복사본·우의 — 이 정도가 기본 세트지.', emotion: 'pointing' },

    { type: 'card', id: 'card_ch1', title: '비상가방은 *쓸 것만*', body: '손전등, 보조배터리, 호루라기, 물(500ml), 에너지바, 비닐백에 넣은 신분증·연락처 사본, 비옷 — 이 7가지를 한 가방에 모아 현관 가까이.', source: '국민재난안전포털 · 가정용 재난대비 키트' },
  ],
};
