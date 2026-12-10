import Phaser from 'phaser';
import { DEPTH } from '../config.ts';
import { addHud } from '../core/hud.ts';
import { coinValue } from '../logic/economy.ts';
import { run } from '../logic/run.ts';
import { sfx } from '../core/audio.ts';
import type { GameScene } from '../scenes/GameScene.ts';

const POOL_SIZE = 500;
const PICK_UP_DISTANCE = 8;
const PULL_SPEED = 3; // px per frame towards the hero inside the pickup radius
const HERO_CENTER = 6; // coins fly to the hero's middle, not the feet

/** Coins on the floor: dropped by enemies, pulled in by the hero's pickup radius. */
export class Coins {
  private readonly game: GameScene;
  private readonly pool: Phaser.GameObjects.Group;

  constructor(game: GameScene) {
    this.game = game;
    this.pool = game.add.group({ classType: Phaser.GameObjects.Sprite, maxSize: POOL_SIZE });
  }

  drop(x: number, y: number): void {
    const c = this.pool.get(x, y, 'coin') as Phaser.GameObjects.Sprite | null;
    if (!c) {
      // pool used up: count it straight away
      addHud(this.game.registry, 'coins', 1);
      return;
    }
    c.setActive(true).setVisible(true).setPosition(x, y).setDepth(DEPTH.coin);
    c.play('coin-spin');
    c.anims.setProgress(Math.random());
  }

  update(): void {
    const player = this.game.player;
    const radius = player.stat('pickup');
    const hx = player.x;
    const hy = player.y - HERO_CENTER;
    for (const c of this.onFloor()) {
      const d = Phaser.Math.Distance.Between(c.x, c.y, hx, hy);
      if (d < PICK_UP_DISTANCE) {
        this.collect(c);
      } else if (d < radius) {
        const a = Phaser.Math.Angle.Between(c.x, c.y, hx, hy);
        c.x += Math.cos(a) * PULL_SPEED;
        c.y += Math.sin(a) * PULL_SPEED;
      }
    }
  }

  /** Wave over: every coin still on the floor goes to the hero. */
  collectAll(): void {
    for (const c of this.onFloor()) this.collect(c);
  }

  private onFloor(): Phaser.GameObjects.Sprite[] {
    return (this.pool.getChildren() as Phaser.GameObjects.Sprite[]).filter((c) => c.active);
  }

  private collect(c: Phaser.GameObjects.Sprite): void {
    this.pool.killAndHide(c);
    c.anims.stop();
    sfx(this.game, 'coin');
    // contracts and greed can make one coin worth more
    addHud(this.game.registry, 'coins', coinValue(run, this.game.player.stat('greed'), Math.random()));
  }
}
