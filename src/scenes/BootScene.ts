import Phaser from 'phaser';
import { GameState } from '@/state/GameState';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create(): void {
    GameState.load();
    // Wait for web font to be ready before continuing so first text doesn't flash.
    const fonts = (document as any).fonts;
    const cont = () => this.scene.start('Preload');
    if (fonts && typeof fonts.ready?.then === 'function') {
      fonts.ready.then(cont).catch(cont);
    } else {
      cont();
    }
  }
}
