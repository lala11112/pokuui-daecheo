import Phaser from 'phaser';

export const GAME_WIDTH = 1280;
export const GAME_HEIGHT = 720;

export const COLORS = {
  bg: 0x0b101e,
  panel: 0x1a2540,
  panelLight: 0x243154,
  ink: 0xf5f7ff,
  inkSoft: 0xc7d1ec,
  inkMuted: 0x8aa0d0,
  accent: 0xffd166,
  accentDeep: 0xe8a93a,
  danger: 0xef476f,
  good: 0x06d6a0,
  rain: 0x4cc9f0,
} as const;

export const FONTS = {
  body: '"Pretendard Variable", Pretendard, "Noto Sans KR", sans-serif',
  display: '"Pretendard Variable", Pretendard, "Noto Sans KR", sans-serif',
} as const;

export const STORAGE_KEY = 'evolution_of_heavy_rain.v1';

export function makeGameConfig(parent: string): Phaser.Types.Core.GameConfig {
  return {
    type: Phaser.AUTO,
    parent,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    backgroundColor: COLORS.bg,
    pixelArt: false,
    roundPixels: true,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: GAME_WIDTH,
      height: GAME_HEIGHT,
    },
    audio: {
      disableWebAudio: false,
    },
    input: {
      activePointers: 3,
    },
    dom: {
      createContainer: false,
    },
    fps: {
      target: 60,
      forceSetTimeOut: false,
    },
    render: {
      antialias: true,
      pixelArt: false,
    },
  };
}
