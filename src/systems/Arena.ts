import Phaser from 'phaser';
import { ARENA, DEPTH } from '../config.ts';
import { LAYERS, RUN } from '../data/index.ts';
import { floor } from '../core/ui.ts';
import { setHud } from '../core/hud.ts';
import type { LayerDef } from '../types.ts';
import type { GameScene } from '../scenes/GameScene.ts';

const CLEAR_MIDDLE = 80; // decorations stay this far from the middle, where the hero lands and the seal sits
const SEAL_FRAMES = 4;

/** The floor of the current layer: tiles, decorations, the wall carving, and on the last layer the seal. */
export class Arena {
  index = 0;
  private readonly game: GameScene;
  private objects: Phaser.GameObjects.GameObject[] = [];
  private seal: Phaser.GameObjects.Image | null = null;
  private sealCracks = 0;

  constructor(game: GameScene) {
    this.game = game;
  }

  get layer(): LayerDef {
    return LAYERS[this.index];
  }

  get isLastLayer(): boolean {
    return this.index === LAYERS.length - 1;
  }

  build(index: number): void {
    for (const obj of this.objects) obj.destroy();
    this.objects = [];
    this.seal = null;
    this.index = index;
    const L = this.layer;
    const add = this.game.add;
    setHud(this.game.registry, { layerName: L.name });

    this.objects.push(...floor(this.game, ARENA.width, ARENA.height, 1, DEPTH.floor, L.floor, L.floorWeights));
    for (let i = 0; i < RUN.decorations; i++) {
      const frame = Phaser.Math.Between(0, L.decoFrames - 1);
      const [x, y] = this.freeSpot(CLEAR_MIDDLE, 0);
      const depth = L.flatDeco.includes(frame) ? DEPTH.flat : DEPTH.actor + y;
      this.objects.push(add.image(x, y, L.deco, frame).setOrigin(0.5, 1).setDepth(depth));
    }
    const [kx, ky] = this.freeSpot(CLEAR_MIDDLE, 0);
    this.objects.push(add.image(kx, ky, 'carvings', L.carving).setOrigin(0.5, 0.9).setDepth(DEPTH.actor + ky));

    if (L.seal) {
      this.seal = add.image(ARENA.width / 2, ARENA.height / 2, 'seal', this.sealCracks).setDepth(DEPTH.flat);
      this.objects.push(this.seal);
    }
  }

  /** A guardian fell: the seal cracks further (it shows on the last layer). */
  crackSeal(): void {
    this.sealCracks += 1;
    this.seal?.setFrame(Math.min(SEAL_FRAMES - 1, this.sealCracks));
  }

  /** A random point at least `fromCenter` from the middle and (if not 0) `fromHero` from the hero. */
  freeSpot(fromCenter: number, fromHero: number): [number, number] {
    const player = this.game.player;
    for (let i = 0; i < 40; i++) {
      const x = Phaser.Math.Between(20, ARENA.width - 20);
      const y = Phaser.Math.Between(24, ARENA.height - 10);
      if (Phaser.Math.Distance.Between(x, y, ARENA.width / 2, ARENA.height / 2) < fromCenter) continue;
      if (fromHero && player.isNear(x, y, fromHero)) continue;
      return [x, y];
    }
    return [20, 24];
  }

  /** A random spawn point, preferably out of the hero's reach. */
  spawnPoint(): [number, number] {
    let x = 0;
    let y = 0;
    for (let tries = 0; tries < 20; tries++) {
      x = Phaser.Math.Between(24, ARENA.width - 24);
      y = Phaser.Math.Between(24, ARENA.height - 24);
      if (!this.game.player.isNear(x, y, RUN.spawnMinDistance)) break;
    }
    return [x, y];
  }
}
