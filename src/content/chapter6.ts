import type { ChapterScript } from './index';

export const chapter6: ChapterScript = {
  id: 'chapter6',
  title: '6장 · 비가 그친 뒤',
  bgm: 'bgm_ending',
  steps: [
    { type: 'bg', key: 'bg_hallway_empty', fade: 600 },
    { type: 'rain', intensity: 'off' },
    { type: 'portrait', who: 'firefighter', emotion: 'normal', side: 'right', action: 'show' },
    { type: 'say', who: 'firefighter', text: '비는 그쳤지만, 진짜 위험은 *지금부터*인 경우가 많아요.' },
    { type: 'portrait', who: 'ubi', emotion: 'normal', side: 'left', action: 'show' },
    { type: 'say', who: 'ubi', text: '맞아. 침수됐던 가전제품, 흙탕물에 닿은 식수, 곰팡이… 보이지 않는 것들이 남지.' },
    { type: 'say', who: 'ubi', text: '비 그친 뒤 해야 할 일을 *순서대로* 정리해보자.', emotion: 'pointing' },

    { type: 'minigame', id: 'AftermathChecklist' },

    { type: 'say', who: 'ubi', text: '잘했어. 폭우 대응은 "비 오기 전 → 비 오는 중 → 비 그친 후" 세 박자야.', emotion: 'happy' },
    { type: 'say', who: 'ubi', text: '한 명이 알면 한 명이 살고, 가족이 알면 가족이 산다. 옆 사람한테도 알려줘.', emotion: 'relieved' },

    { type: 'card', id: 'card_ch6', title: '비가 그친 뒤에', body: '① 침수된 가전·콘센트 *만지지 말 것* (마르고 점검 후) ② 수돗물·식수 점검 ③ 환기·소독으로 곰팡이 차단 ④ 안전신문고로 시설 파손 신고. 끝났다고 해서 끝난 게 아니다.', source: '국민재난안전포털 · 호우 후 대응' },
  ],
};
