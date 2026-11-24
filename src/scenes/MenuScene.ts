import Phaser from 'phaser';
import { floor, label } from '../core/ui.ts';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('menu');
  }

  create(): void {
    const { width, height } = this.scale;
    floor(this, width, height, 5);
    this.add.rectangle(0, 0, width, height, 0x0d0812, 0.55).setOrigin(0);

    label(this, width / 2, 120, 'GREEDBOUND', 72, '#ffb347');
    label(this, width / 2, 180, 'prototype', 22, '#c8b8d8');

    this.add.sprite(width / 2 - 470, 360, 'brawler').setScale(5).play('brawler-idle');
    this.add.sprite(width / 2 - 320, 360, 'hero').setScale(5).play('hero-idle');
    this.add.sprite(width / 2 - 170, 360, 'sharpshooter').setScale(5).play('sharpshooter-idle');
    this.add.sprite(width / 2 + 60, 370, 'crawler').setScale(5).setFlipX(true).play('crawler-crawl');
    const bat = this.add.sprite(width / 2 + 240, 330, 'bat').setScale(5).play('bat-fly');
    this.add.sprite(width / 2 + 420, 370, 'spitter').setScale(5).setFlipX(true).play('spitter-idle');
    this.tweens.add({ targets: bat, y: 315, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    label(this, width / 2, 540, '[ENTER]  Play', 30);
    label(this, width / 2, 585, '[G]  Sprite gallery', 30);
    label(this, width / 2, 630, '[W]  World: layers, hazards, bosses', 30);
    label(this, width / 2, 680, 'WASD / arrows to move - the hero shoots on his own', 18, '#9a8aa8');

    const kb = this.input.keyboard!;
    kb.once('keydown-ENTER', () => this.scene.start('select'));
    kb.once('keydown-SPACE', () => this.scene.start('select'));
    kb.once('keydown-G', () => this.scene.start('gallery'));
    kb.once('keydown-W', () => this.scene.start('world'));
  }
}
