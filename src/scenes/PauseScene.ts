import Phaser from 'phaser';
import { label } from '../core/ui.ts';
import { button } from '../core/button.ts';
import { toggleMute } from '../core/sound.ts';
import { loadSettings } from '../logic/save.ts';
import type { GameScene } from './GameScene.ts';
import { sfx } from '../core/audio.ts';

// ESC or P during a fight. The game scene is paused under this one.

export class PauseScene extends Phaser.Scene {
  private muteBtn!: ReturnType<typeof button>;

  constructor() {
    super('pause');
  }

  create(): void {
    const { width, height } = this.scale;
    const game = this.scene.get('game') as GameScene;
    this.add.rectangle(0, 0, width, height, 0x0d0812, 0.7).setOrigin(0);
    label(this, width / 2, 210, 'PAUSED', 64, '#ffb347');

    button(this, width / 2, 330, 320, 56, 'Resume  [Esc]', () => this.resume());
    this.muteBtn = button(this, width / 2, 400, 320, 56, '', () => this.mute());
    button(this, width / 2, 470, 320, 56, 'Quit to menu', () => {
      this.scene.stop();
      game.quit();
    });
    label(this, width / 2, 540, 'The run is saved at every shop. Continue it from the menu.', 16, '#9a8aa8');
    this.showMute();

    const kb = this.input.keyboard!;
    kb.on('keydown-ESC', () => this.resume());
    kb.on('keydown-P', () => this.resume());
    kb.on('keydown-M', () => this.mute());
    this.events.once('shutdown', () => kb.removeAllListeners());
  }

  private mute(): void {
    toggleMute(this);
    this.showMute();
  }

  private showMute(): void {
    this.muteBtn.setLabel(loadSettings().mute ? 'Sound: OFF  [M]' : 'Sound: ON  [M]');
  }

  private resume(): void {
    sfx(this, 'pause');
    this.scene.stop();
    this.scene.resume('game');
  }
}
