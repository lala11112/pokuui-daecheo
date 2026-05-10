import Phaser from 'phaser';
import { makeGameConfig } from '@/config';
import { BootScene } from '@/scenes/BootScene';
import { PreloadScene } from '@/scenes/PreloadScene';
import { TitleScene } from '@/scenes/TitleScene';
import { ChapterScene } from '@/scenes/ChapterScene';
import { NotebookScene } from '@/scenes/NotebookScene';
import { SandboxScene } from '@/scenes/SandboxScene';
import { EndingScene } from '@/scenes/EndingScene';

import { EmergencyKitGame } from '@/scenes/minigames/EmergencyKitGame';
import { RouteMapGame } from '@/scenes/minigames/RouteMapGame';
import { FloodPressureSim } from '@/scenes/minigames/FloodPressureSim';
import { Call119Game } from '@/scenes/minigames/Call119Game';
import { HazardSpotGame } from '@/scenes/minigames/HazardSpotGame';
import { AftermathChecklist } from '@/scenes/minigames/AftermathChecklist';

const config = makeGameConfig('game');
config.scene = [
  BootScene,
  PreloadScene,
  TitleScene,
  ChapterScene,
  NotebookScene,
  SandboxScene,
  EndingScene,
  EmergencyKitGame,
  RouteMapGame,
  FloodPressureSim,
  Call119Game,
  HazardSpotGame,
  AftermathChecklist,
];

// Clear loading-fallback markup once the canvas is mounted
const parent = document.getElementById('game');
if (parent) {
  const fallback = parent.querySelector('.loading-fallback');
  if (fallback) fallback.remove();
}

new Phaser.Game(config);
