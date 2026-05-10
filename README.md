# 폭우의 대처

한국 중학생을 대상으로 한 **폭우 안전 교육 인터랙티브 웹 게임**.

> 한 명이 알면 한 명이 살고, 가족이 알면 가족이 산다.

## 어떻게 실행하나요

```bash
npm install
npm run dev          # 개발 서버 (http://localhost:5173)
npm run build        # 정적 빌드 → dist/
npm run preview      # 빌드 산출물 미리보기
```

## 스프라이트 생성 (선택)

미니게임의 도식적 효과(원·사각형으로 그린 차/사람/물 등)를 OpenAI **gpt-image-2**(2026-04-21 출시)로
정식 일러스트로 교체할 수 있어요. 스프라이트 PNG가 없어도 게임은 그대로 동작합니다(원시 도형 폴백).
다른 모델을 쓰고 싶으면 `.env`의 `OPENAI_IMAGE_MODEL`을 변경 (예: `gpt-image-1`, `dall-e-3`).

### 1. OpenAI API 키 발급

1. [platform.openai.com](https://platform.openai.com) 가입 → 우측 상단 프로필 → **Billing**.
2. 카드 등록 → **Add to credit balance**로 $5 정도 충전 (이번 작업엔 $1 미만 사용).
3. **API keys** → **Create new secret key** → 이름 부여 후 `sk-...` 키 복사.

### 2. 환경 변수 설정

```bash
cp .env.example .env
# .env를 열고 OPENAI_API_KEY=sk-... 를 붙여넣기
```

`.env`는 `.gitignore`에 포함되어 있어 절대 커밋되지 않습니다.

### 3. 생성

```bash
npm run gen:sprites:dry          # 어떤 프롬프트가 보내질지 미리 확인 (API 호출 없음)
npm run gen:sprites -- --only=bag_open   # 1장만 생성해서 품질 확인 (~$0.03)
npm run gen:sprites              # 전체 ~20장 일괄 생성 (~$0.60–$1.20)
npm run gen:sprites -- --force   # 이미 있어도 다시 생성 (재시도 시)
```

생성된 PNG는 `public/sprites/<이름>.png`에 저장되고, 다음 게임 실행 시 자동으로
`spr_<이름>` 키로 로드되어 미니게임에서 *원시 도형 대신* 사용됩니다.

### 4. 마음에 안 드는 결과 재생성

해당 PNG 파일만 삭제 후 `npm run gen:sprites` 다시 실행 (캐시 미적중 → 재호출).
프롬프트를 바꾸려면 [`scripts/sprite-prompts.ts`](scripts/sprite-prompts.ts)에서 수정.

## 무엇이 들어있나요

- **인트로** + 6개 챕터 + 샌드박스 + 엔딩 (총 약 15~20분)
- 챕터별 1개의 미니게임으로 *행동 원칙을 직접 체험*
  - 1장 비상가방 꾸리기 (드래그앤드롭)
  - 2장 하굣길 경로 선택 (지도)
  - 3장 수압 슬라이더 시뮬레이션
  - 4장 119 신고 정보 구성
  - 5장 산사태 징후 찾기
  - 6장 사후 점검 우선순위 정렬
- 챕터마다 *교훈 카드* 1장 → 수첩에 모임
- **샌드박스**: 강수량·위치·시간을 바꿔가며 권장 행동 확인
- 자막 ON/OFF, 모바일 가로 모드 가이드, `localStorage` 저장/이어하기

## 기술 스택

- Phaser 3 + Vite + TypeScript
- 정적 호스팅 (GitHub Pages / Netlify)
- 콘텐츠는 `src/content/*.ts`에 분리되어 있어 비개발자도 PR로 수정 가능

## 디렉토리

```
assets/                 — 이미지/오디오 (Vite publicDir)
src/
  main.ts               — 부트스트랩
  config.ts             — 색상·폰트·게임 설정
  state/GameState.ts    — 진행도, 카드, 자막 옵션 (localStorage)
  scenes/
    BootScene.ts        — 폰트 로드 후 Preload
    PreloadScene.ts     — 에셋 일괄 로드 + 진행률 UI
    TitleScene.ts       — 타이틀 + 시작/이어하기
    ChapterScene.ts     — 시나리오 JSON 재생기 (다이얼로그/선택지/카드/미니게임 호출)
    NotebookScene.ts    — 수집한 카드 보관함
    SandboxScene.ts     — 강수량·위치·시간 시뮬레이터
    EndingScene.ts      — 엔딩 + 공유 + 외부 링크
    minigames/          — 6개 미니게임 씬
  content/              — 챕터 시나리오 (intro, chapter1~6)
  ui/                   — DialogueBox, ChoiceButtons, Card, ProgressBar
  utils/                — audio.ts (BGM/SFX), animations.ts (호흡/비), assetManifest.ts
docs/sources.md         — 행정안전부 출처 매핑
```

## 콘텐츠 검수 출처

전 챕터의 정답 행동은 행정안전부 **국민재난안전포털** ([safekorea.go.kr](https://www.safekorea.go.kr)) "재난유형별 → 호우/낙뢰/산사태" 행동요령을 기준으로 작성.
세부 매핑은 [docs/sources.md](docs/sources.md) 참조.

## 라이선스 / 헌정

- 게임 코드는 *MIT* 가정. 에셋은 사용자가 직접 제작/획득(GPT 이미지·Suno·무료 SFX 사이트).
- *The Evolution of Trust* (Nicky Case, 2017)에 헌정.
