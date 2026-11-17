import Phaser from 'phaser';
import { floor, label } from '../core/ui.ts';

interface Item {
  sheet: string;
  anim?: string;
  frame?: number;
  name: string;
  flip?: boolean;
}

export class GalleryScene extends Phaser.Scene {
  private sprites: Phaser.GameObjects.Sprite[] = [];
  private paused = false;
  private frameStrips: Phaser.GameObjects.Container | null = null;

  constructor() {
    super('gallery');
  }

  create(): void {
    const { width, height } = this.scale;
    this.sprites = [];
    this.paused = false;
    floor(this, width, height, 5);
    this.add.rectangle(0, 0, width, 70, 0x0d0812, 0.8).setOrigin(0);
    label(this, width / 2, 36, 'Sprite gallery  -  all art drawn as code, 1 sprite pixel = 5 screen pixels', 22);

    const characters: Item[] = [
      { sheet: 'hero', anim: 'hero-walk', name: 'Mercenary' },
      { sheet: 'brawler', anim: 'brawler-walk', name: 'Brawler' },
      { sheet: 'sharpshooter', anim: 'sharpshooter-walk', name: 'Sharpshooter' },
      { sheet: 'guide', anim: 'guide-loop', name: 'The guide' },
      { sheet: 'crawler', anim: 'crawler-crawl', name: 'Crawler' },
      { sheet: 'bat', anim: 'bat-fly', name: 'Bat' },
      { sheet: 'spitter', anim: 'spitter-loop', name: 'Spitter' },
    ];
    if (!this.anims.exists('guide-loop')) {
      this.anims.create({
        key: 'guide-loop',
        frames: this.anims.generateFrameNumbers('guide', { frames: [0, 1, 0, 1, 2, 3, 2, 3, 4, 5, 4, 5] }),
        frameRate: 2,
        repeat: -1,
      });
    }
    if (!this.anims.exists('spitter-loop')) {
      this.anims.create({
        key: 'spitter-loop',
        frames: this.anims.generateFrameNumbers('spitter', { frames: [0, 4, 4, 5, 5, 0] }),
        frameRate: 4,
        repeat: -1,
      });
    }
    characters.forEach((it, i) => {
      const x = 100 + i * 180;
      this.add.image(x, 268, 'shadow').setScale(5).setAlpha(it.sheet === 'bat' ? 0.5 : 1);
      const s = this.add.sprite(x, it.sheet === 'bat' ? 180 : 200, it.sheet).setScale(5);
      if (it.anim) s.play(it.anim);
      this.sprites.push(s);
      label(this, x, 310, it.name, 18);
    });

    const props: Item[] = [
      { sheet: 'coin', anim: 'coin-spin', name: 'Coin' },
      { sheet: 'bullet', anim: 'bullet', name: 'Pistol' },
      { sheet: 'pellet', anim: 'pellet', name: 'Pellet' },
      { sheet: 'round', anim: 'round', name: 'Rifle' },
      { sheet: 'rune', anim: 'rune', name: 'Rune bolt' },
      { sheet: 'flash', anim: 'flash-loop', name: 'Flash' },
      { sheet: 'acid', anim: 'acid', name: 'Acid' },
      { sheet: 'puff', anim: 'puff-loop', name: 'Burst' },
    ];
    if (!this.anims.exists('flash-loop')) {
      this.anims.create({ key: 'flash-loop', frames: this.anims.generateFrameNumbers('flash', { frames: [0, 1, 1, 1, 1] }), frameRate: 10, repeat: -1 });
      this.anims.create({ key: 'puff-loop', frames: this.anims.generateFrameNumbers('puff', { frames: [0, 1, 2, 3, 4, 4, 4] }), frameRate: 10, repeat: -1 });
    }
    props.forEach((it, i) => {
      const x = 70 + i * 96;
      const s = this.add.sprite(x, 420, it.sheet).setScale(it.sheet === 'puff' ? 5 : 7);
      if (it.anim) s.play(it.anim);
      this.sprites.push(s);
      label(this, x, 490, it.name, 15);
    });

    // shrines, buff icons and the loot chest
    if (!this.anims.exists('shrine-loop')) {
      this.anims.create({ key: 'shrine-loop', frames: this.anims.generateFrameNumbers('shrines', { start: 0, end: 5 }), frameRate: 3, repeat: -1 });
      this.anims.create({ key: 'chest-loop', frames: this.anims.generateFrameNumbers('chest', { frames: [0, 0, 1, 0, 1, 2, 3, 3, 3, 3] }), frameRate: 5, repeat: -1 });
    }
    const shrine = this.add.sprite(900, 400, 'shrines').setScale(4).play('shrine-loop');
    const chest = this.add.sprite(1150, 410, 'chest').setScale(4).play('chest-loop');
    this.sprites.push(shrine, chest);
    label(this, 900, 490, 'Shrines', 15);
    label(this, 1150, 490, 'Loot chest', 15);
    for (let i = 0; i < 3; i++) this.add.image(900 + (i - 1) * 40, 528, 'buffs', i).setScale(2);

    this.add.rectangle(0, height - 150, width, 150, 0x0d0812, 0.8).setOrigin(0);
    label(this, width / 2, height - 110, '[W] world: layers, hazards, bosses   [F] every frame   [SPACE] pause   [ESC] menu', 20, '#c8b8d8');
    label(this, width / 2, height - 70, 'Sprites are text grids in art/*.ts, built to PNG by "npm run sprites"', 18, '#9a8aa8');

    const kb = this.input.keyboard!;
    kb.on('keydown-ESC', () => this.scene.start('menu'));
    kb.on('keydown-SPACE', () => {
      this.paused = !this.paused;
      this.sprites.forEach((s) => (this.paused ? s.anims.pause() : s.anims.resume()));
    });
    kb.on('keydown-F', () => this.toggleFrames());
    kb.on('keydown-W', () => this.scene.start('world'));
    this.events.once('shutdown', () => kb.removeAllListeners());
  }

  /** Overlay with every frame of every character sheet side by side. */
  private toggleFrames(): void {
    if (this.frameStrips) {
      this.frameStrips.destroy();
      this.frameStrips = null;
      return;
    }
    const { width, height } = this.scale;
    const c = this.add.container(0, 0).setDepth(100);
    c.add(this.add.rectangle(0, 0, width, height, 0x0d0812, 0.94).setOrigin(0));
    const rows: Array<[string, number]> = [['hero', 8], ['brawler', 8], ['sharpshooter', 8], ['guide', 6]];
    rows.forEach(([sheet, count], r) => {
      const y = 95 + r * 150;
      c.add(label(this, 90, y, sheet, 20));
      for (let f = 0; f < count; f++) {
        c.add(this.add.image(220 + f * 130, y, sheet, f).setScale(4));
        c.add(label(this, 220 + f * 130, y + 62, String(f), 14, '#9a8aa8'));
      }
    });
    c.add(label(this, width / 2, height - 30, '[F] close', 18, '#c8b8d8'));
    this.frameStrips = c;
  }
}
