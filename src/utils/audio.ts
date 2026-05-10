import Phaser from 'phaser';
import { GameState } from '@/state/GameState';

const BGM_KEYS = ['bgm_menu', 'bgm_chapter', 'bgm_crisis', 'bgm_ending'] as const;

let currentBgmKey: string | null = null;

/**
 * Robustly start a BGM. Always nukes any existing bgm-prefixed sounds first
 * so scene transitions can't leave zombie tracks playing in parallel.
 * (Earlier crossfade approach lost its onComplete cleanup when scene tweens
 * were destroyed mid-fade.)
 */
export function playBgm(scene: Phaser.Scene, key: string, fadeMs = 600): void {
  if (currentBgmKey === key) {
    const stillPlaying = scene.sound.getAllPlaying().some((s) => (s as any).key === key);
    if (stillPlaying) return;
  }
  hardStopAllBgm(scene);
  currentBgmKey = key;
  const next = scene.sound.add(key, { loop: true, volume: 0 });
  next.play();
  scene.tweens.add({
    targets: next,
    volume: GameState.bgmVolume,
    duration: fadeMs,
  });
}

export function stopBgm(scene: Phaser.Scene, _fadeMs = 400): void {
  hardStopAllBgm(scene);
  currentBgmKey = null;
}

function hardStopAllBgm(scene: Phaser.Scene): void {
  for (const k of BGM_KEYS) {
    try {
      // removeByKey stops and removes all live instances of this key from the manager.
      (scene.sound as any).removeByKey?.(k);
    } catch { /* noop */ }
  }
  // Belt-and-suspenders: also catch any stragglers
  try {
    const all = (scene.sound as any).sounds as Phaser.Sound.BaseSound[] | undefined;
    if (all) {
      for (const s of all.slice()) {
        const sk = (s as any).key as string | undefined;
        if (sk && sk.startsWith('bgm_')) {
          try { s.stop(); s.destroy(); } catch { /* noop */ }
        }
      }
    }
  } catch { /* noop */ }
}

/**
 * Default cap (ms). Long ambient-style SFX (rain, siren, water rising, thunder)
 * sound bloated when played to completion in this educational pace; we hard-cut
 * them so feedback stays snappy. UI clicks (~150ms) finish well within this.
 */
const SFX_DEFAULT_CAP_MS = 1200;

export function playSfx(scene: Phaser.Scene, key: string, volumeScale = 1, durationMs?: number): void {
  if (!scene.cache.audio.exists(key)) return;
  const sound = scene.sound.add(key, { volume: GameState.sfxVolume * volumeScale });
  sound.play();
  const cap = durationMs ?? SFX_DEFAULT_CAP_MS;
  // Stop at cap with a tiny fade so it doesn't click off mid-waveform.
  scene.time.delayedCall(Math.max(60, cap - 80), () => {
    if (!(sound as any).isPlaying) {
      try { sound.destroy(); } catch { /* noop */ }
      return;
    }
    scene.tweens.add({
      targets: sound,
      volume: 0,
      duration: 80,
      onComplete: () => {
        try { sound.stop(); sound.destroy(); } catch { /* noop */ }
      },
    });
  });
  sound.once('complete', () => {
    try { sound.destroy(); } catch { /* noop */ }
  });
}

export function refreshBgmVolume(scene: Phaser.Scene): void {
  if (!currentBgmKey) return;
  const playing = scene.sound.getAllPlaying().find((s) => (s as any).key === currentBgmKey);
  if (playing) (playing as any).volume = GameState.bgmVolume;
}
