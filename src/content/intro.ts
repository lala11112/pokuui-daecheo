import type { ChapterScript } from './index';

export const intro: ChapterScript = {
  id: 'intro',
  title: '인트로 — 너의 여름',
  bgm: 'bgm_menu',
  steps: [
    { type: 'bg', key: 'bg_classroom', fade: 600 },
    { type: 'rain', intensity: 'light' },
    { type: 'wait', ms: 400 },
    { type: 'portrait', who: 'ubi', emotion: 'normal', side: 'left', action: 'show' },
    { type: 'say', who: 'ubi', text: '안녕! 나는 우비. 오늘은 너랑 같이 비 오는 날을 한번 살아볼 거야.' },
    { type: 'say', who: 'ubi', text: '이 게임은 짧아. 15분쯤? 그런데 이 15분이 언젠가 너를 살릴 수도 있어.', emotion: 'pointing' },
    { type: 'portrait', who: 'student', emotion: 'normal', side: 'right', action: 'show' },
    { type: 'say', who: 'student', text: '비 오는 날이 뭐 그렇게 위험해요? 그냥 우산 쓰면 되잖아요.' },
    { type: 'say', who: 'ubi', text: '대부분은 그래. 그런데 한 시간에 50mm가 넘는 "집중호우"는 좀 달라.', emotion: 'normal' },
    { type: 'sfx', key: 'sfx_thunder', volume: 0.7 },
    { type: 'rain', intensity: 'heavy' },
    { type: 'wait', ms: 500 },
    { type: 'say', who: 'ubi', text: '도로가 잠기고, 차는 떠다니고, 반지하 창문으로 흙탕물이 차오르는 일이 진짜로 일어나.', emotion: 'sad' },
    { type: 'say', who: 'ubi', text: '그런 일이 갑자기 닥쳤을 때 — 어떻게 행동할지 *몸이* 알고 있어야 해.', emotion: 'pointing' },
    { type: 'say', who: 'ubi', text: '이 게임은 한 챕터에 한 가지 상황을 줄게. 직접 골라보고, 직접 느껴봐.' },
    { type: 'say', who: 'ubi', text: '준비됐어? 첫 번째 상황은 "비가 온다는 예보"가 떴을 때야.', emotion: 'happy' },
    { type: 'portrait', who: 'student', side: 'right', action: 'hide' },
    { type: 'portrait', who: 'ubi', side: 'left', action: 'hide' },
    { type: 'card', id: 'card_intro', title: '폭우는 행동의 문제다', body: '우리는 비를 예측할 순 없지만, 행동은 미리 정할 수 있어. 이 챕터들을 끝내면, 너는 6개의 행동 카드를 가진 사람이 돼.', source: '행정안전부 국민재난안전포털' },
  ],
};
