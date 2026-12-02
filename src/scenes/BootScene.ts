import Phaser from 'phaser';
import sheets from '../generated/sheets.json';
import sounds from '../generated/sounds.json';
import { createAnims } from '../core/anims.ts';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  preload(): void {
    for (const [name, s] of Object.entries(sheets)) {
      this.load.spritesheet(name, `assets/${name}.png`, { frameWidth: s.frameW, frameHeight: s.frameH });
    }
    // sound effects and loops, made by tools/build-sounds.ts
    for (const key of sounds) this.load.audio(key, `assets/audio/${key}.wav`);
  }

  create(): void {
    createAnims(this);
    this.scene.start('menu');
  }
}
