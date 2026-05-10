import type { ChapterScript } from './index';

export const chapter5: ChapterScript = {
  id: 'chapter5',
  title: '5장 · 숨은 신호',
  bgm: 'bgm_crisis',
  steps: [
    { type: 'bg', key: 'scene_landslide', fade: 500 },
    { type: 'rain', intensity: 'heavy' },
    { type: 'portrait', who: 'ubi', emotion: 'normal', side: 'left', action: 'show' },
    { type: 'say', who: 'ubi', text: '폭우는 단독으로 오지 않아. 산사태·낙뢰·돌풍이 같이 와.' },
    { type: 'say', who: 'ubi', text: '하지만 산사태에는 *징후*가 있어. 잘 보면 보여.', emotion: 'pointing' },

    { type: 'minigame', id: 'HazardSpotGame' },

    { type: 'say', who: 'ubi', text: '갈라진 땅, 흙탕물 솟구침, 기울어진 나무·전봇대 — 이런 게 보이면 산은 *이미* 움직이는 중이야.', emotion: 'sad' },
    { type: 'say', who: 'ubi', text: '낙뢰가 칠 땐 *나무 아래 X, 평지에 웅크려 무릎 모으기*. 우산은 접고.', emotion: 'pointing' },

    { type: 'card', id: 'card_ch5', title: '징후를 안다는 것', body: '산사태 징후: 갈라진 땅, 흙탕물 솟구침, 기울어진 나무, 갑자기 마른 샘. 보이면 즉시 산 반대 방향으로. 낙뢰: 평지에 웅크려 머리 보호, 금속·우산은 멀리.', source: '국민재난안전포털 · 산사태/낙뢰 행동요령' },
  ],
};
