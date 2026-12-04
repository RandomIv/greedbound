import Phaser from 'phaser';
import { floor, label } from '../core/ui.ts';
import { button } from '../core/button.ts';
import { applySoundSettings } from '../core/sound.ts';
import { playMusic } from '../core/audio.ts';
import { HEROES, heroDef } from '../data/index.ts';
import { loadRecords, loadRun } from '../logic/save.ts';

// Title screen: Play, Continue (if a run is saved), Records. G and W still open Sasha's sprite pages.

export class MenuScene extends Phaser.Scene {
  private records: Phaser.GameObjects.GameObject[] = [];

  constructor() {
    super('menu');
  }

  create(): void {
    const { width, height } = this.scale;
    applySoundSettings(this);
    playMusic(this, 'amb-shop');
    this.records = [];
    floor(this, width, height, 5);
    this.add.rectangle(0, 0, width, height, 0x0d0812, 0.6).setOrigin(0);
    // the pit: a dark hole in the middle with a glow at the bottom
    this.add.ellipse(width / 2, 380, 520, 200, 0x000000, 0.55);
    const glow = this.add.ellipse(width / 2, 390, 300, 90, 0xff6a2a, 0.12);
    this.tweens.add({ targets: glow, alpha: 0.3, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    const title = label(this, width / 2, 110, 'GREEDBOUND', 84, '#ffb347');
    this.tweens.add({ targets: title, y: 104, duration: 1800, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    label(this, width / 2, 175, 'Fifteen nights. Three layers. One treasure at the bottom.', 20, '#c8b8d8');

    this.add.sprite(width / 2 - 470, 380, 'brawler').setScale(5).play('brawler-idle');
    this.add.sprite(width / 2 - 360, 380, 'hero').setScale(5).play('hero-idle');
    this.add.sprite(width / 2 - 250, 380, 'sharpshooter').setScale(5).play('sharpshooter-idle');
    this.add.sprite(width / 2 + 250, 390, 'crawler').setScale(5).setFlipX(true).play('crawler-crawl');
    const bat = this.add.sprite(width / 2 + 360, 340, 'bat').setScale(5).play('bat-fly');
    this.add.sprite(width / 2 + 470, 390, 'spitter').setScale(5).setFlipX(true).play('spitter-idle');
    this.tweens.add({ targets: bat, y: 325, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.add.sprite(width / 2, 300, 'guide').setScale(4).setOrigin(0.5, 0.9).play('guide-0').setAlpha(0.8);

    const save = loadRun();
    let y = 500;
    if (save) {
      button(this, width / 2, y, 360, 52, `Continue: ${heroDef(save.run.hero).name}, wave ${save.nextWave}`, () => this.scene.start('game', { resume: true }), 20);
      y += 64;
    }
    button(this, width / 2, y, 360, 52, 'Play  [Enter]', () => this.scene.start('select'));
    button(this, width / 2, y + 64, 360, 52, 'Records', () => this.toggleRecords());
    label(this, width / 2, 700, 'WASD move - the hero shoots on his own - ESC pause - M mute      G gallery   W world', 14, '#6a5a78');

    const kb = this.input.keyboard!;
    kb.on('keydown-ENTER', () => this.scene.start('select'));
    kb.on('keydown-SPACE', () => this.scene.start('select'));
    kb.on('keydown-G', () => this.scene.start('gallery'));
    kb.on('keydown-W', () => this.scene.start('world'));
    kb.on('keydown-ESC', () => this.toggleRecords(false));
    this.events.once('shutdown', () => kb.removeAllListeners());
  }

  private toggleRecords(show = this.records.length === 0): void {
    for (const o of this.records) o.destroy();
    this.records = [];
    if (!show) return;
    const { width } = this.scale;
    const r = loadRecords();
    const add = (o: Phaser.GameObjects.GameObject) => this.records.push(o);
    const box = this.add.rectangle(width / 2, 360, 520, 380, 0x140c1c, 0.97).setStrokeStyle(3, 0xffb347);
    box.setInteractive().on('pointerdown', () => this.toggleRecords(false));
    add(box);
    add(label(this, width / 2, 210, 'Records', 34, '#ffb347'));
    const rows: Array<[string, string]> = [
      ['Best wave', String(r.bestWave)],
      ['Runs', String(r.runs)],
      ['Total kills', String(r.kills)],
      ...HEROES.map((h): [string, string] => [`Wins as ${h.name}`, String(r.wins[h.key])]),
    ];
    rows.forEach(([k, v], i) => {
      add(label(this, width / 2 - 200, 265 + i * 38, k, 20, '#9a8aa8').setOrigin(0, 0.5));
      add(label(this, width / 2 + 200, 265 + i * 38, v, 22).setOrigin(1, 0.5));
    });
    add(label(this, width / 2, 520, 'click or ESC to close', 14, '#6a5a78'));
  }
}
