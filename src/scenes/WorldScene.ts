import Phaser from 'phaser';
import { label } from '../core/ui.ts';

// Art page for the three layers of the Pit: a patch of floor with decorations and the layer's
// enemies, the seal carving and hazard of that layer, and the guardian waiting at its end.

interface Layer {
  title: string;
  floor: string;
  deco: string;
  decoFrames: number;
  carving: number;
  enemies: Array<[string, string]>; // sheet, anim
  hazard: { sheet: string; anim: string; name: string };
  boss: { sheet: string; anim: string; name: string };
}

const LAYERS: Layer[] = [
  {
    title: 'Dirt  -  waves 1-5',
    floor: 'floor-dirt',
    deco: 'deco-dirt',
    decoFrames: 5,
    carving: 0,
    enemies: [['crawler', 'crawler-crawl'], ['bat', 'bat-fly']],
    hazard: { sheet: 'barrel', anim: 'world-barrel', name: 'Powder barrel' },
    boss: { sheet: 'boss-sentinel', anim: 'world-sentinel', name: 'Sentinel' },
  },
  {
    title: 'Caves  -  waves 6-10',
    floor: 'floor-cave',
    deco: 'deco-cave',
    decoFrames: 5,
    carving: 1,
    enemies: [['spitter', 'spitter-idle'], ['brute', 'brute-walk']],
    hazard: { sheet: 'spikes', anim: 'world-spikes', name: 'Spike trap' },
    boss: { sheet: 'boss-warden', anim: 'world-warden', name: 'Warden' },
  },
  {
    title: 'Volcano  -  waves 11-15',
    floor: 'floor-volcano',
    deco: 'deco-volcano',
    decoFrames: 3,
    carving: 2,
    enemies: [['splitter', 'splitter-crawl'], ['bat', 'bat-fly']],
    hazard: { sheet: 'lava', anim: 'lava', name: 'Lava pool' },
    boss: { sheet: 'boss-maw', anim: 'world-maw', name: 'Pit Maw' },
  },
];

export class WorldScene extends Phaser.Scene {
  private sprites: Phaser.GameObjects.Sprite[] = [];
  private paused = false;

  constructor() {
    super('world');
  }

  create(): void {
    const { width, height } = this.scale;
    this.sprites = [];
    this.paused = false;
    this.makeAnims();
    this.add.rectangle(0, 0, width, height, 0x0d0812).setOrigin(0);
    label(this, width / 2, 28, 'The Pit  -  three layers, one guardian each', 24);

    LAYERS.forEach((layer, i) => this.drawLayer(layer, 32 + i * 416));

    label(this, width / 2, height - 24, '[SPACE] pause   [ESC] gallery', 18, '#c8b8d8');
    const kb = this.input.keyboard!;
    kb.on('keydown-ESC', () => this.scene.start('gallery'));
    kb.on('keydown-SPACE', () => {
      this.paused = !this.paused;
      this.sprites.forEach((s) => (this.paused ? s.anims.pause() : s.anims.resume()));
    });
    this.events.once('shutdown', () => kb.removeAllListeners());
  }

  private drawLayer(layer: Layer, x0: number): void {
    const S = 3;
    const tile = 16 * S;
    const top = 84;
    label(this, x0 + 192, 62, layer.title, 20, '#ffd08a');

    // floor patch, 8 x 3 tiles, mostly the plain tile
    const rnd = new Phaser.Math.RandomDataGenerator([layer.floor]);
    for (let ty = 0; ty < 3; ty++) {
      for (let tx = 0; tx < 8; tx++) {
        const r = rnd.frac();
        const frame = r < 0.62 ? 0 : r < 0.8 ? 1 : r < 0.93 ? 2 : 3;
        this.add.image(x0 + tx * tile, top + ty * tile, layer.floor, frame).setOrigin(0).setScale(S);
      }
    }
    // decorations along the back of the patch
    for (let d = 0; d < layer.decoFrames; d++) {
      this.add.image(x0 + 30 + d * 76, top + 26 + (d % 2) * 14, layer.deco, d).setScale(S);
    }
    // this layer's enemies standing on it
    layer.enemies.forEach(([sheet, anim], k) => {
      const x = x0 + 110 + k * 170;
      this.add.image(x, top + 132, 'shadow').setScale(S * 0.8, S).setAlpha(sheet === 'bat' ? 0.5 : 1);
      const s = this.add.sprite(x, top + (sheet === 'bat' ? 74 : 92), sheet).setScale(S).play(anim);
      if (k === 1 && sheet !== 'bat') s.setFlipX(true);
      this.sprites.push(s);
    });

    // carving and hazard
    const row = top + 3 * tile + 64;
    this.add.image(x0 + 70, row, 'carvings', layer.carving).setScale(S);
    label(this, x0 + 70, row + 58, 'Seal carving', 15, '#9a8aa8');
    const hz = this.add.sprite(x0 + 200, row + (layer.hazard.sheet === 'lava' ? 0 : 8), layer.hazard.sheet).setScale(S);
    hz.play(layer.hazard.anim);
    this.sprites.push(hz);
    label(this, x0 + 200, row + 58, layer.hazard.name, 15, '#9a8aa8');
    if (layer.carving === 2) {
      const seal = this.add.sprite(x0 + 320, row - 4, 'seal').setScale(1.5).play('world-seal');
      this.sprites.push(seal);
      label(this, x0 + 320, row + 58, 'The seal', 15, '#9a8aa8');
    } else if (layer.hazard.sheet === 'barrel') {
      const boom = this.add.sprite(x0 + 320, row, 'explosion').setScale(S).play('world-explosion');
      this.sprites.push(boom);
      label(this, x0 + 320, row + 58, 'Barrel blast', 15, '#9a8aa8');
    } else {
      this.add.image(x0 + 320, row, layer.deco, 3).setScale(S);
      label(this, x0 + 320, row + 58, 'Puddle', 15, '#9a8aa8');
    }

    // the guardian
    const by = row + 190;
    this.add.image(x0 + 192, by + 88, 'shadow').setScale(S * 2, S * 1.4);
    const boss = this.add.sprite(x0 + 192, by, layer.boss.sheet).setScale(S).play(layer.boss.anim);
    this.sprites.push(boss);
    label(this, x0 + 192, by + 112, `Guardian: ${layer.boss.name}`, 18, '#a8fff4');
  }

  /** Looping showcase versions of the one-shot game animations. */
  private makeAnims(): void {
    const loops: Array<[string, string, number[], number]> = [
      ['world-barrel', 'barrel', [0, 0, 0, 0, 1, 2, 1, 2, 1, 2], 6],
      ['world-explosion', 'explosion', [0, 1, 2, 3, 4, 5, 5, 5, 5, 5], 10],
      ['world-spikes', 'spikes', [0, 0, 0, 1, 1, 2, 3, 3, 3, 3, 2], 8],
      ['world-sentinel', 'boss-sentinel', [0, 1, 0, 1, 2, 2, 3, 3], 3],
      ['world-warden', 'boss-warden', [0, 1, 0, 1, 2, 2, 3, 3], 3],
      ['world-maw', 'boss-maw', [0, 1, 2, 2, 2, 3, 3, 2, 2, 3, 3, 2], 3],
      ['world-seal', 'seal', [0, 0, 1, 1, 2, 2, 3, 3], 2],
    ];
    for (const [key, sheet, frames, rate] of loops) {
      if (this.anims.exists(key)) continue;
      this.anims.create({ key, frames: this.anims.generateFrameNumbers(sheet, { frames }), frameRate: rate, repeat: -1 });
    }
  }
}
