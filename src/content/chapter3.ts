import type { ChapterScript } from './index';

export const chapter3: ChapterScript = {
  id: 'chapter3',
  title: '3장 · 수압의 진실',
  bgm: 'bgm_crisis',
  steps: [
    { type: 'bg', key: 'bg_flooded_underpass', fade: 600 },
    { type: 'rain', intensity: 'heavy' },
    { type: 'sfx', key: 'sfx_water_rising', volume: 0.7 },
    { type: 'portrait', who: 'ubi', emotion: 'sad', side: 'left', action: 'show' },
    { type: 'say', who: 'ubi', text: '여기는 침수가 시작된 지하차도. 차 안에 사람이 있다고 가정해보자.' },
    { type: 'say', who: 'ubi', text: '문을 열고 빠져나오면 되겠지? — 정말 그럴까?', emotion: 'pointing' },

    { type: 'minigame', id: 'FloodPressureSim' },

    { type: 'say', who: 'ubi', text: '느꼈어? 물이 30cm만 차도 차문은 거의 안 열려. 60cm가 넘으면 완전히 못 열어.', emotion: 'sad' },
    { type: 'say', who: 'ubi', text: '그래서 *침수 전에* 빠져나오는 게 첫 번째 답이야. 시동이 꺼졌고 이미 갇혔다면 — 창문을 깨야 해.', emotion: 'pointing' },
    { type: 'say', who: 'ubi', text: '머리받침대(헤드레스트)를 뽑아 금속 봉으로 *유리 모서리*를 친다. 가운데가 아니라 모서리.', emotion: 'normal' },
    { type: 'choice', retryOnWrong: true, options: [
      { id: 'center', label: '유리 한가운데를 세게 친다', correct: false, feedback: '가운데는 잘 안 깨져. 유리는 *모서리*에서 깨지기 시작해.' },
      { id: 'corner', label: '유리 모서리를 친다', correct: true, feedback: '맞아. 모서리·구석을 노려야 작은 힘으로 깨진다.' },
      { id: 'door', label: '문을 더 세게 민다', correct: false, feedback: '수압은 사람보다 강해. 60cm 넘으면 어른 둘이 밀어도 안 열려.' },
    ] },

    { type: 'card', id: 'card_ch3', title: '30cm 룰', body: '침수 30cm = 차문이 안 열리는 수위. 차가 멈췄고 물이 차오르면 즉시 *시동 끄고 차 버리고* 고지대로. 갇혔다면 헤드레스트로 유리 *모서리*를 친다.', source: '국민재난안전포털 · 차량 침수 행동요령' },
  ],
};
