import Phaser from 'phaser';
import { floor, label } from '../core/ui.ts';
import { button } from '../core/button.ts';
import { HEROES, WEAPONS } from '../data/index.ts';
import { sfx } from '../core/audio.ts';

// Pick one of the three heroes (click a card, or A / D / 1 2 3), then the intro story.
// The game itself starts with this.scene.start('game', { hero }).

const DETAIL: Record<string, string> = {
  pistol: 'medium range, steady',
  shotgun: '5 pellets, close range, knockback',
  rifle: 'long range, pierces enemies',
};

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
    this.add.rectangle(0, 0, width, height, 0x0d0812, 0.65).setOrigin(0);
    label(this, width / 2, 60, 'Choose your fighter', 44, '#ffb347');

    HEROES.forEach((h, i) => {
      const x = width / 2 + (i - 1) * 390;
      const card = this.add.rectangle(x, 360, 340, 500, 0x1a1022, 0.9).setStrokeStyle(4, 0x45304f);
      card.setInteractive({ useHandCursor: true });
      card.on('pointerover', () => this.pick(i));
      card.on('pointerdown', () => {
        this.pick(i);
        this.go();
      });
      this.frames.push(card);
      this.add.image(x, 312, 'shadow').setScale(6);
      const s = this.add.sprite(x, 300, h.sheet).setScale(7).setOrigin(0.5, 30 / 32).play(`${h.sheet}-idle`);
      this.sprites.push(s);
      label(this, x, 360, `[${i + 1}]  ${h.name}`, 30);
      const w = WEAPONS[h.weapon];
      label(this, x, 408, w.name, 24, '#ffd08a');
      label(this, x, 438, DETAIL[h.weapon] ?? '', 16, '#c8b8d8');
      label(this, x, 490, h.bonus, 18, '#98d850');
      label(this, x, 522, h.drawback, 18, '#e0584e');
      label(this, x, 570, `HP ${h.stats.maxHp}   armor ${h.stats.armor}`, 16, '#9a8aa8');
    });

    button(this, width / 2 - 160, 660, 260, 52, 'Back  [Esc]', () => this.scene.start('menu'));
    button(this, width / 2 + 160, 660, 260, 52, 'Start  [Enter]', () => this.go());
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
    const was = this.index;
    this.index = (i + HEROES.length) % HEROES.length;
    if (was !== this.index) sfx(this, 'ui-hover');
    this.frames.forEach((f, k) => f.setStrokeStyle(4, k === this.index ? 0xffb347 : 0x45304f));
    this.sprites.forEach((s, k) => s.setAlpha(k === this.index ? 1 : 0.55));
  }

  private go(): void {
    sfx(this, 'ui-click');
    this.registry.set('heroIndex', this.index);
    const hero = HEROES[this.index].key;
    this.scene.start('story', { part: 'intro', hero, next: 'game', nextData: { hero } });
  }
}
