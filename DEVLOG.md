# 폭우의 대처 — 개발 일지

> 한국 중학생을 대상으로 한 **폭우 안전 교육 인터랙티브 웹 게임**
> Phaser 3 + Vite + TypeScript · AI 생성 스프라이트
> **배포 URL**: https://lala11112.github.io/pokuui-daecheo/

## 한 줄 요약
빈 폴더와 보유 자산 50여 장으로 시작해서, 6개 챕터의 인터랙티브 미니게임을 가진 교육용 웹 게임을 만들어 GitHub Pages로 배포까지 마친 과정. 중간에 AI 이미지 생성 API로 일러스트 24장을 추가로 만들었고, 5개 챕터의 미니게임을 각각 다른 방식(타이밍/한붓그리기/연타/시각효과/재현)으로 재설계함.

---

## 0. 출발점

처음 받은 요청은 단순했다:
> "Nicky Case의 *The Evolution of Trust* 같은 느낌으로 폭우 시 대처법을 알려주는 교육 게임을 Phaser로 만들고 싶어. 에셋은 안에 있어."

`C:\Users\a0102\Desktop\game water` 폴더에는 **assets/** 만 들어있었다:
- 배경 이미지 9장 (교실, 거실, 침수된 거리 등)
- 캐릭터 13장 (우비 마스코트 5종 표정, 학생 5종, 소방관 2종)
- 아이템 16장 (손전등, 보조배터리, 호루라기 등 비상가방 후보들)
- 재난 장면 5장
- BGM 4트랙, SFX 12개
- UI 그래픽 5장

코드는 전혀 없는 **그린필드**. 첫 작업은 계획 수립.

---

## 1. 기획 — 무엇을 만들 것인가

플랜 모드로 들어가서 다음을 정했다:

**구조**: 인트로 + 6챕터 + 샌드박스 + 엔딩 (15–20분 분량)

| 챕터 | 핵심 교훈 | 초기 인터랙션 (나중에 대부분 재설계됨) |
|---|---|---|
| 1장 예보가 떴다 | 비상가방 = *실제로 쓸 것*만 | 16개 아이템에서 7개 드래그앤드롭 |
| 2장 하굣길 | 지름길 ≠ 안전한 길 | 3개 경로 중 선택 |
| 3장 수압의 진실 | 30cm = 차문 못 연다 | 슬라이더로 수위 조절 |
| 4장 집이 잠긴다 | 119 신고 4요소 (위치·상황·인원·필요) | 9개 항목 중 4개 선택 |
| 5장 숨은 신호 | 산사태에는 *징후*가 있다 | 이미지에서 위험 신호 5개 찾기 |
| 6장 비가 그친 뒤 | 사후 점검 우선순위 | 6개 작업 정렬 |

**디자인 원칙** (*The Evolution of Trust*에서 차용):
- 한 챕터 = 한 개념 + 한 인터랙션 + 한 교훈 카드
- 미니게임이 *개념을 신체화* (텍스트로 "지하차도 위험"이라 말하지 않고 *직접 느끼게*)
- 실패는 처벌이 아닌 학습 — 같은 지점부터 재시도
- 콘텐츠 정확성은 **safekorea.go.kr** 행정안전부 국민재난안전포털 기준

**스택 결정**:
- Phaser 3.80 (2D, 한국어 폰트·터치·오디오 안정)
- Vite + TypeScript (HMR, 정적 호스팅)
- JSON 시나리오 분리 (콘텐츠/코드 분리, 비개발자도 PR 가능)

---

## 2. 1차 구현 — 한 번에 전체 골조

P0~P5 단계를 따라 거의 한 번에 전체 구조를 만들었다:

**P0 부트스트랩**: `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`. Phaser 게임 객체 + 씬 등록 흐름.

**P1 내러티브 엔진** (`ChapterScene.ts`):
- JSON 스크립트 형식 정의: `{type: 'say', who: 'ubi', text: '...'}`, `{type: 'choice', options: [...]}`, `{type: 'minigame', id: '...'}`, `{type: 'card', ...}`, `{type: 'bg', key: '...'}`, `{type: 'rain', intensity: ...}` 등
- `DialogueBox` (타이핑 효과 + 자막 토글), `ChoiceButtons`, `Card` (앞/뒷면 플립)
- 챕터별 콘텐츠 파일 7개 (`intro.ts`, `chapter1.ts` ~ `chapter6.ts`)

**P2~P5 미니게임 6종**:
- `EmergencyKitGame` — 드래그앤드롭
- `RouteMapGame` — 3개 경로 버튼
- `FloodPressureSim` — 수압 슬라이더 + 게이지
- `Call119Game` — 9개 정보 중 4가지 선택
- `HazardSpotGame` — 이미지 hotspot 클릭
- `AftermathChecklist` — 6개 작업 정렬

부수 씬: `BootScene`, `PreloadScene`, `TitleScene`, `NotebookScene` (카드 모음), `SandboxScene` (강수량 시뮬레이터), `EndingScene` (공유 + 외부 링크).

`npm install` + `npx tsc --noEmit` + `npx vite build` 모두 통과. 1차 v0.1 완료.

---

## 3. 첫 버그 사냥 (사용자 피드백 1차)

**버그 1: 카드 클릭이 안 먹는다**
- 원인: 비 입자 파티클이 `depth=900`인데 카드는 `depth=500`. 비가 카드 위에 깔림. 게다가 화면 하단 DialogueBox의 투명 클릭존(`alpha=0` interactive Rectangle)이 카드 일부를 가리고 있었음.
- 수정: 카드 표시 전 DialogueBox 숨김, 카드 depth 1000, 모달 백드롭(depth 950, 클릭하면 닫힘) 추가.

**버그 2: BGM이 중첩됨**
- 원인: BGM 페이드아웃 트윈이 씬에 묶여 있었는데, 씬이 전환되면 트윈이 같이 죽으면서 `onComplete`(소리 destroy)가 호출 안 됨 → *좀비 사운드*가 남음. 챕터 중 "메뉴" 버튼을 누르면 자주 발생.
- 수정: `playBgm`/`stopBgm`을 *모든 bgm_ 사운드를 강제 stop+remove* 후 새로 시작하도록. 크로스페이드는 잃지만 정확성 우선.

---

## 4. UI 디테일 + 자막 겹침 (피드백 2차)

사용자가 EmergencyKitGame 스크린샷을 보내며 자막이 가방 패널 헤더와 겹친다고 지적. 다른 미니게임도 비슷한 패턴이었다.

**수정**:
- 우측에 패널 있는 모든 미니게임 자막에 `wordWrap: { width: 880~900 }` 적용
- 자막 텍스트 짧게 다듬기

같이 받은 피드백: "스탠딩 일러스트가 너무 커". 캐릭터 portrait 크기 조정 시작.

---

## 5. 끝나지 않는 캐릭터 크기 전쟁

이 부분이 *진짜 골치 아팠다*. 사용자는 "너무 커"를 4번 연속 말했고, 매번 줄였는데도 똑같이 컸다.

**시도 1**: targetH 460 → 320 → 220 → 150 → 100 → 80 → 70. 매번 줄여도 똑같음.

**시도 2**: `setCrop` + `setDisplaySize` 조합 시도. 복잡해서 폐기.

**시도 3**: 원본 PNG에 투명 여백이 많을 거라 추측. **`trimTexture` 유틸 작성** — PreloadScene에서 각 캐릭터 이미지를 캔버스로 그린 뒤, 알파 채널 스캔해서 *진짜 캐릭터 bbox*를 찾아 트림한 새 텍스처로 교체.

```ts
// PreloadScene.create()에서:
for (const k of PORTRAIT_KEYS_TO_TRIM) trimTexture(this, k);
```

여전히 컸다.

**시도 4**: `setScale` 대신 `setDisplaySize`로 명시적 픽셀 크기 강제. 여전히 컸다.

**진짜 원인 발견** (`src/utils/animations.ts`):
```ts
export function breathe(scene, target, scale = 1.02, duration = 2200) {
  return scene.tweens.add({
    targets: target,
    scaleX: { from: 1, to: scale },   // ← 절대값 1!
    scaleY: { from: 1, to: scale },
    ...
  });
}
```

`breathe()` 함수가 *절대값 `from: 1`* 로 시작해서, `setDisplaySize`로 설정한 0.08 같은 작은 스케일을 매 호흡 사이클마다 *1.0 = 원본 크기* 로 강제 복원하고 있었음. 모든 사이즈 조정이 이 한 줄에 무력화됐던 것.

**수정**:
```ts
const baseX = target.scaleX ?? 1;
const baseY = target.scaleY ?? 1;
scaleX: { from: baseX, to: baseX * scaleAmount },  // ← 상대값
scaleY: { from: baseY, to: baseY * scaleAmount },
```

이후 캐릭터가 의도한 크기로 표시됨. 사용자 만족. *교훈*: 절대값 트윈 vs 상대값 트윈은 라이브 객체에 큰 차이.

---

## 6. 챕터 3 배경 + 차문 두드림 애니메이션

사용자: "챕터 3 배경 너무 이상해. 세로 배경을 가로로 늘려놨잖아."

`scene_flooded_underpass_car` (세로 비율 이미지)를 `Math.max` 스케일로 캔버스에 맞추다 보니 어색하게 늘어났음. 가로 배경 `bg_flooded_underpass`로 교체.

같이 요청: "실제로 차에 갇힌 사람이 문을 두드리는 애니메이션 추가해줘".

`FloodPressureSim`의 도식적 차 단면(직사각형 문 + 원·사각형 사람)에:
- 사람을 Container로 재구성 (머리 원 + 몸 사각형 + 별도 팔 사각형, origin 어깨)
- 평상시 위아래 끄덕임 (1.4초 yoyo)
- 수위 15cm 넘으면 자동 두드림 (수위 높을수록 빈도 증가)
- "문 열기 시도" 누르면 *세게* 두드림 (팔 -55° 회전 + 몸 흔들림 + 문 덜컹임 + 노란 임팩트 라인)

같이 받은 피드백: "효과음이 너무 길어". `playSfx`에 1.2초 기본 캡 추가 + 80ms 페이드아웃.

---

## 7. 산사태 미니게임 전면 재설계

사용자가 챕터 5 스크린샷을 보내며: "위험한 곳 찾기 위치가 완전 이상해요. 그냥 산사태 징후 버튼으로 누르게 해주세요".

문제: 산사태 일러스트에 "갈라진 땅 (0.18, 0.42)" 같은 좌표로 hotspot을 찍어뒀는데, 이미지에 그런 게 그려져 있을 리가 없었음 (AI 생성 일러스트는 일반적 산사태 풍경이라). 사용자가 봤을 때 *완전 임의 위치*에 클릭존이 있는 셈.

**해결**: 클릭 hotspot 방식 → *8개 버튼 퀴즈*. 5개 진짜 징후 + 3개 함정(빗방울 굵어짐, 안개, 시냇물 정상 흐름). 각 버튼 클릭 시 *해당 현상의 작은 시각 효과*가 참고 이미지 위에 잠깐 재생.

```ts
case 'crack':  this.fxCrack(a); break;    // 빨간 지그재그 그어짐
case 'mud':    this.fxMud(a); break;       // 갈색 원 7개 위로 분출
case 'tilt':   this.fxTilt(a); break;      // 나무 -22도 기울어짐
// ... 8종
```

오답에도 시각 효과를 준 이유: 텍스트만으로 "징후 아니야"라고 하면 학습 없이 X 표시일 뿐. 그 현상이 *어떻게 보이는지*를 보여주면 왜 헷갈리는지 더 잘 이해됨.

---

## 8. 타이틀 변경 + 정답 셔플

사용자: "게임 제목은 폭우의 *대처*야. 그리고 헌정한다는건 쓰지 말아줘."

전역 grep 후 "폭우의 진화" → "폭우의 대처"로 모두 교체. "Nicky Case의 「신뢰의 진화」를 헌정하며" 문구 삭제 (타이틀·엔딩·영문 부제·공유 텍스트).

같이: "챕터 1의 정답이 너무 앞쪽에만 있어서 부자연스러워". `init()`에서 `Phaser.Utils.Array.Shuffle`로 16개 아이템 매번 셔플하도록 변경.

같이: "Call119에서 정답을 미리 알려주지 말자". 각 옵션 카드의 `[위치]/[상황]/[잡음]` 카테고리 라벨 제거. 텍스트만 보고 *내용으로* 판단해야 함.

---

## 9. AI 스프라이트 생성 — gpt-image 도입

사용자: "동그라미나 네모로 자동차랑 사람을 만든 거 자체가 퀄리티 낮아보여. GPT image 2 모델로 스프라이트 뽑아서 더 풍성하게 만들자. API 필요하면 알려줘."

플랜 모드로 들어가서:
1. OpenAI API 키 발급 가이드 (platform.openai.com → Billing → API keys)
2. 22장 스프라이트 목록 (Ch1 가방·먼지·지퍼 / Ch2 학생·침수 / Ch3 차·운전자·물·노크 / Ch5 8개 효과)
3. `scripts/generate-sprites.ts` Node 스크립트: 캐시 + dry-run + --only + --force
4. 공통 스타일 prefix: "Flat 2D illustration, Korean educational game art style, soft pastel colors, transparent background..."
5. 챕터별 애니메이션 재설계 — 단일 스프라이트 + Phaser 트윈

`gpt-image-2` 사용하려 했지만 **organization verification 필요** (403 에러). 사용자가 verification 제출했으나 검토 중. **gpt-image-1**으로 폴백.

20장 일괄 생성:
- bag_open ✓ (백팩 일러스트, 완벽)
- walker_student ✓ (노란 비옷 입은 학생)
- car_interior_cutaway ⚠️ (그라데이션 배경 + 운전석에 이미 사람 모형)
- knock_impact_burst ⚠️ (가운데 꽃 같은 게 들어감)
- fx_ground_crack ⚠️ (지그재그 균열이 아니라 다이아몬드 토템 모양)
- fx_shockwave_ring ⚠️ (가운데가 빈 링이 아니라 솔리드 디스크)
- 나머지 15장 ✓

문제 4장 프롬프트 더 강하게 수정해서 재생성:
- car: "EMPTY seat (NO person, NO mannequin)" 명시
- knock: "NO flowers, NO smoke clouds" 명시
- crack: "NOT a diamond or totem pattern", "horizontal lightning-bolt-shaped crack" 비유
- shockwave: "CENTER MUST BE COMPLETELY EMPTY and transparent", "like a tire seen from above" 비유

3장은 한 번에 OK, fx_ground_crack은 한 번 더 다시 (이번엔 갈색 흙 직사각형 배경 들어감) → 프롬프트 더 강하게 "ONLY a thin crack stroke on fully transparent background, NO rectangular ground tile" → 깔끔한 지그재그 균열 획득.

**총 비용**: ~23장 호출 ≈ $0.95 (gpt-image-1 표준 ~$0.04/장).

---

## 10. 가장 큰 함정 — Vite publicDir 잘못 설정

사용자: "Ch1 미니게임은 잘 되는데, Ch2/Ch3/Ch5 스프라이트가 *전혀* 안 보임. 그대로 도형 폴백."

원인 추적: `vite.config.ts`의 `publicDir: 'assets'`. 스프라이트는 `public/sprites/`에 저장했는데, Vite는 `assets/`만 서빙. 즉 **404로 떨어지고 있었던 것**. 게임 코드는 `texture.exists()` 체크로 graceful fallback이라 도형으로 떨어졌고, 사용자 입장에서는 "아무것도 안 바뀜"으로 보였음.

수정: `public/sprites/` → `assets/sprites/` 이동. `generate-sprites.ts`의 저장 경로도 변경.

새로고침. 사용자: "sprite로 잘 뜨네."

이 한 줄짜리 설정 실수가 *몇 라운드의 피드백 동안* 묻혀 있었던 것. *교훈*: 정적 자산 경로는 빌드 도구와 코드 양쪽에서 일치해야 한다.

---

## 11. 미니게임 대대적 개편 — 사용자 비전이 또렷해짐

사용자 피드백 패턴이 명확해졌다: *각 미니게임을 "진짜 미니게임"으로 만들자*.

### 11-1. Ch1 비상가방 — 타이밍 컨베이어 벨트

사용자: "ch1 가방싸는거 좀 더 미니게임 형식으로 만들어주라. 물건이 가운데에 왔을때 타이밍 맞춰서 버튼누르면 그 물건을 가방에 담는 거지"

**완전 재작성**:
- 16개 아이템 그리드 → **컨베이어 벨트** (좌→우, 한 개씩 등장)
- 화면 중앙에 노란 캐치존 (`CATCH_HALF_W = 100`)
- 큰 **GRAB!** 버튼 (Space/Enter 키 지원)
- 캐치존에 있을 때 누르면:
  - 정답 → 학생이 잡아 가방으로 던지는 2단계 베지어 애니 (그리드→학생 손→가방 슬롯)
  - 오답 → 빨간 흔들림 + 폭파 + 피드백
- 잡지 못한 정답은 풀에 재투입 → 막히지 않음
- 7개 정답 잡으면 지퍼 닫힘 + finish

사용자: "물건 더 자주 날아오게 해줘. 너무 느림" → `ITEM_DURATION` 3200ms → 2000ms, `SPAWN_DELAY` 500ms → 180ms.

### 11-2. Ch2 하굣길 — 한붓그리기

사용자: "ch2도 한붓그리기 게임처럼 만들어줘. 하천이랑 지하차도 지나가게 그으면 안되는 한붓그리기 게임으로 만들어줘."

**완전 재작성**:
- 3개 경로 버튼 선택 방식 → **마우스 드래그 한붓그리기**
- 학교 마커에서 시작 → 집 마커에서 끝
- 금지 구역 2개: 하천 (좌측 스트립), 지하차도 (하단 중앙) — 빨간 반투명 + 라벨
- 드래그 중 금지 구역 진입 → 경로 빨갛게 + 실패 + 자동 리셋
- 집 마커 30px 이내 도달 + 펜업 → 성공
- 성공 시 작은 워커가 그린 경로 따라 글라이드

### 11-3. Ch3 수압 — 시간 제한 연타

사용자: "ch3는 시간내에 빨리 누르는 게임 알지? 그런 느낌으로 만들어보자. 수위가 높을수록 힘들어지고 불가능한건 아예 아무리 빨리 눌러도 성공할 수 없게 만드는 거야."

**완전 재작성**:
- 수위 슬라이더 그대로 (학습 단계)
- "문 열기 도전" → **5초 윈도우** 시작
- 그 안에 PRESS! 버튼/Space/Enter **연타** → 힘 게이지 채움
- 힘 게이지가 임계선 넘으면 성공
- 임계선은 수위 함수: `threshold = 25 + (cm/30)^1.6 * 110`
- 누름 이득 `PRESS_GAIN=11`, 시간 감쇠 `DECAY=30/초`, 초당 6번 가정 → 5초 최대 ~180 누적
- **결과**: 30cm까지 가능, 40cm 위는 *수학적으로 불가능*

학습 메시지가 수위·실패 횟수에 따라 변함:
- 30cm 이하 실패: "더 빨리!"
- 30~50cm 실패: "한 사람으론 거의 안 돼"
- 50cm 초과: "사람 힘으로 절대 안 열린다"
- 45cm+ 2회 실패: "→ 이때는 *창문 모서리*를 깨고 빠져나오는 게 답"

*30cm 룰*을 손가락으로 직접 느끼게 하는 것이 핵심 학습 포인트.

### 11-4. Ch5 산사태 — 작고 동적으로

사용자: "Ch5 너무 저퀄이야. 뜯어고쳐줘."

8개 효과 모두 **사이즈 ~50% 축소** + **다단계 애니** 재작성:
- 균열: 화면 진동 + 좌우로 *그어지는* (scaleX 0→1) + 후속 떨림
- 흙탕물: Back.easeOut로 솟구침 + 측면 흙 입자 분출 + 정점 진동
- 나무 기울어짐: -22° 천천히 → -45° 쾅 + 카메라 흔들림 + 밑동 흙먼지
- 마른 샘: 물방울 4개가 차례로 사라짐 (마르는 연출)
- 산울림: 빨간 화면 플래시 + 강한 카메라 흔들림 + 충격파 링 3개
- 폭우/안개/시냇물: 어두운 오버레이 / 표류 / 반짝이

### 11-5. Ch6 사후 점검 — 학생 재현 시퀀스

사용자: "Ch6 사후 점검도 집안에 있는 학생이 선택지를 고른 순서대로 실제로 행동하게 연출해줘."

정렬 게임은 유지하되, *정답 확정 후 재현 시퀀스* 추가:
- 거실 무대 패널 슬라이드인
- 학생 캐릭터가 6개 액션 스테이션 사이를 *걸어다님* (걷는 호흡 bob)
- 각 스테이션에서 해당 아이콘 sprite 등장 + 학생 끄덕임
- 이를 위해 **새 스프라이트 4장 추가 생성** (gpt-image-1):
  - `home_breaker_box` (두꺼비집)
  - `home_gas_valve` (가스 밸브)
  - `home_faucet` (수도꼭지)
  - `home_window_vent` (창문 환기)
- 사진(📷)·신고(📱)는 이모지로 처리

---

## 12. 무한 재플레이 옵션

사용자: "CH2 한붓그리기랑 CH3 연타 게임은 플레이 하고 싶은 만큼 하고 넘어가게 만들자. 한번 하고 끝나니까 감질나네"

Ch2가 성공 시 자동으로 `finish()` 호출하던 것을 제거. 대신:
- 첫 성공 *전*: "다음으로 →" 버튼 회색/비활성
- 첫 성공 *후*: 노란색 활성 — 사용자가 직접 클릭해야 진행
- "↻ 다시 그리기" 버튼은 항상 활성
- 클릭만 해도 이전 경로 자동 클리어 → 즉시 재시도 가능
- "✓ 또 도착! (N번째)" 카운터로 여러 경로 시도 격려

Ch3는 이미 "교훈 확인" 버튼이 있어서 라벨만 **"다음으로 →"** 로 통일.

---

## 13. 배포 — GitHub Pages

사용자: "이 게임을 해볼 수 있게 배포하자. 깃허브로 배포해줘."

### 사전 점검
- `.gitignore`에 `.env`·`node_modules`·`dist` 포함 확인
- 소스 코드에 API 키 노출 없음 확인 (grep `sk-proj-` → 0 hits in tracked files)
- `vite.config.ts`의 `base: './'` — 상대 경로라 어떤 서브경로 배포에도 OK

### 워크플로우
`.github/workflows/deploy.yml` 작성: push → npm ci → vite build → upload-pages-artifact → deploy-pages.

### Push
사용자가 `https://github.com/lala11112/pokuui-daecheo.git` 저장소 만들고 URL 공유.
- `git init -b main` → `git add .` → `.env` 미스테이지 확인 → commit → `git remote add origin ...` → `git push -u origin main` (154MB, ~1분)

### Pages 활성화
첫 워크플로우 실행이 *실패* (Pages 비활성화 상태였음). `gh api -X POST repos/.../pages -f build_type=workflow`로 활성화 후 `gh workflow run deploy.yml`로 재실행 → **성공**.

### 최종 URL
> 🌐 **https://lala11112.github.io/pokuui-daecheo/**

이후 push할 때마다 자동 재배포.

---

## 최종 구조

```
game water/
├─ .github/workflows/deploy.yml          GitHub Pages 자동 배포
├─ assets/
│  ├─ images/      bg_*, char_*, item_*, scene_*, ui_*     (보유 자산, 50장)
│  ├─ sprites/     spr_*  (AI 생성 24장)
│  └─ audio/       bgm_*.wav, sfx_*.mp3
├─ scripts/
│  ├─ generate-sprites.ts        OpenAI API 호출, 캐시·dry-run·--only
│  └─ sprite-prompts.ts          24장 프롬프트 + 공통 스타일 prefix
├─ src/
│  ├─ main.ts, config.ts
│  ├─ state/GameState.ts         localStorage 저장
│  ├─ scenes/
│  │  ├─ Boot, Preload, Title    부트스트랩 + 자동 트림
│  │  ├─ Chapter                 JSON 시나리오 재생기 + 다이얼로그 + 카드
│  │  ├─ Notebook                수집한 카드 보관함
│  │  ├─ Sandbox                 강수량·위치·시간 시뮬레이터
│  │  ├─ Ending                  공유 + 안전신문고 링크
│  │  └─ minigames/
│  │     ├─ EmergencyKitGame     컨베이어 타이밍
│  │     ├─ RouteMapGame         한붓그리기
│  │     ├─ FloodPressureSim     시간 제한 연타
│  │     ├─ Call119Game          정보 4요소 선택
│  │     ├─ HazardSpotGame       8버튼 + 시각 효과
│  │     └─ AftermathChecklist   정렬 + 재현 시퀀스
│  ├─ content/                   intro, chapter1~6 시나리오
│  ├─ ui/                        DialogueBox, ChoiceButtons, Card, ProgressBar
│  └─ utils/                     audio, animations, assetManifest, trimTexture
├─ DEVLOG.md                     (이 문서)
└─ README.md                     실행/배포/스프라이트 가이드
```

## 개발 통계

- 챕터: **6개** + 인트로 + 샌드박스 + 엔딩
- 미니게임: **6종** (타이밍·드로잉·연타·선택·찾기·정렬)
- 보유 자산: **50여 장** (배경·캐릭터·아이템·재난 장면·UI)
- AI 생성 스프라이트: **24장** (gpt-image-1, 총 ~$1)
- 코드: TypeScript **~3,800줄** (씬·UI·유틸 합계)
- 콘텐츠: TypeScript 시나리오 **7개 챕터 파일**

## 핵심 학습 포인트 (개발 회고)

1. **절대값 트윈은 위험하다** — `breathe()` 한 줄이 모든 사이즈 조정을 무력화했던 경험. 라이브 객체에 트윈할 때는 *현재 값 기반 상대* 트윈을 써야 한다.

2. **자산 경로는 빌드 도구와 코드가 같이 봐야 한다** — `publicDir: 'assets'`와 코드의 `'public/sprites/...'` 경로 불일치가 며칠 동안 묻혀 있었다.

3. **Phaser Rectangle의 `.height = X` 함정** — 생성 후 직접 `height` 변경하면 내부 geom과 origin 오프셋이 갱신 안 됨. `setSize` 또는 `scaleY`를 써야 함. 게이지가 거꾸로 자라던 원인.

4. **AI 일러스트는 *negative* 프롬프트가 중요** — "EMPTY seat (NO person, NO mannequin)" 같은 강한 negative 없이는 의도치 않은 요소가 들어옴. "NOT a diamond pattern" 같은 *모양 부정* 도 효과 있음.

5. **교육 게임의 미니게임은 *개념을 신체화*해야 한다** — Ch3가 단순 슬라이더에서 5초 연타로 바뀌면서 "30cm 룰"이 머리가 아닌 손가락으로 학습됨. 이게 *The Evolution of Trust*에서 배운 핵심 디자인 철학.

6. **사용자 피드백을 액면 그대로 신뢰하기** — "너무 커"를 4번 들으면서 "원본 PNG에 여백이 많을 거"라고 추측하며 트림 함수까지 만들었지만, 진짜 원인은 다른 곳에 있었다. 사용자가 보는 게 *진짜로 큰* 거라면, 내가 작게 만들었다고 생각하는 코드 어딘가가 실은 작동 안 하고 있는 것.

7. **그래스풀 폴백은 디버깅을 가린다** — 스프라이트 못 찾으면 도형 폴백으로 떨어지는 설계 자체는 좋았지만, *왜 폴백으로 떨어지는지* 사용자는 알 수 없었음. 콘솔에 한 줄이라도 워닝을 찍었다면 publicDir 버그를 더 빨리 잡았을 것.

## 다음에 할 수 있는 일

- BGM `.wav` 4장(71MB)을 ffmpeg로 `.ogg` 변환 → ~7MB → 첫 로딩 10배 빨라짐
- gpt-image-2 verification 후 일러스트 재생성으로 품질 상향
- safekorea.go.kr 호우 행동요령 페이지 캡처해 `docs/sources.md`에 매핑 표 정리 (검수 추적성)
- 중학생 3~5명 사용성 테스트
- 모바일 실기기 + Lighthouse 모바일 점수 확인
- 자막 ON/OFF, 키보드 네비게이션 등 접근성 점검

---

🤖 *이 개발 일지는 Claude(Sonnet 4.7)와 사용자가 약 60턴의 대화를 통해 작업한 과정을 정리한 것입니다.*
