import Phaser from 'phaser';
import { floor, label } from '../core/ui.ts';
import { HEROES, WEAPONS } from '../data/index.ts';

// Pick one of the three heroes. Each hero has one weapon for the whole run.
// Placeholder for testing: the real select screen is Vlad's (menus and UI screens).
// The only contract with the game: this.scene.start('game', { hero: 'mercenary' | 'brawler' | 'sharpshooter' }).

export class SelectScene extends Phaser.Scene {
  private index = 0;
  private frames: Phaser.GameObjects.Rectangle[] = [];
  private sprites: Phaser.GameObjects.Sprite[] = [];

  constructor() {
    super('select');
  }

  create(): void {
    const { width, height } = this.scale;
    this.frames = [];
    this.sprites = [];
    floor(this, width, height, 5);
    this.add.rectangle(0, 0, width, height, 0x0d0812, 0.6).setOrigin(0);
    label(this, width / 2, 70, 'Choose your fighter', 44, '#ffb347');

    HEROES.forEach((h, i) => {
      const x = width / 2 + (i - 1) * 390;
      const card = this.add.rectangle(x, 380, 340, 520, 0x1a1022, 0.85).setStrokeStyle(4, 0x45304f);
      this.frames.push(card);
      this.add.image(x, 352, 'shadow').setScale(6);
      const s = this.add.sprite(x, 340, h.sheet).setScale(7).setOrigin(0.5, 30 / 32).play(`${h.sheet === 'hero' ? 'hero' : h.key}-idle`);
      this.sprites.push(s);
      label(this, x, 400, `[${i + 1}]  ${h.name}`, 30);
      const w = WEAPONS[h.weapon];
      label(this, x, 450, w.name, 24, '#ffd08a');
      const detail = h.weapon === 'pistol' ? 'medium range, steady' : h.weapon === 'shotgun' ? `${w.pellets} pellets, close range, knockback` : 'long range, pierces enemies';
      label(this, x, 482, detail, 16, '#c8b8d8');
      label(this, x, 530, h.bonus, 18, '#98d850');
      label(this, x, 562, h.drawback, 18, '#e0584e');
    });

    label(this, width / 2, 685, 'A / D or 1 2 3 to choose     ENTER to start     ESC back', 18, '#9a8aa8');
    this.pick(Number(this.registry.get('heroIndex') ?? 0));

    const kb = this.input.keyboard!;
    kb.on('keydown-A', () => this.pick(this.index - 1));
    kb.on('keydown-LEFT', () => this.pick(this.index - 1));
    kb.on('keydown-D', () => this.pick(this.index + 1));
    kb.on('keydown-RIGHT', () => this.pick(this.index + 1));
    kb.on('keydown-ONE', () => this.pick(0));
    kb.on('keydown-TWO', () => this.pick(1));
    kb.on('keydown-THREE', () => this.pick(2));
    kb.on('keydown-ENTER', () => this.go());
    kb.on('keydown-SPACE', () => this.go());
    kb.on('keydown-ESC', () => this.scene.start('menu'));
    this.events.once('shutdown', () => kb.removeAllListeners());
  }

  private pick(i: number): void {
    this.index = (i + HEROES.length) % HEROES.length;
    this.frames.forEach((f, k) => f.setStrokeStyle(4, k === this.index ? 0xffb347 : 0x45304f));
    this.sprites.forEach((s, k) => s.setAlpha(k === this.index ? 1 : 0.55));
  }

  private go(): void {
    this.registry.set('heroIndex', this.index);
    this.scene.start('game', { hero: HEROES[this.index].key });
  }
}
