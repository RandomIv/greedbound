import Phaser from 'phaser';
import { DEPTH } from '../../config.ts';
import { HAZARDS } from '../../data/index.ts';
import { barrelCount } from '../../logic/scaling.ts';
import { waveMods } from '../../logic/contracts.ts';
import type { Hazard } from '../Hazards.ts';
import type { Shot } from '../Projectiles.ts';
import type { GameScene } from '../../scenes/GameScene.ts';

const B = HAZARDS.barrels;
const EXPLOSION_SCALE = 3.4;

/** Powder barrels (the dirt): placed at the start of each wave; a shot lights the fuse, two shots set it off. Nearby barrels chain. */
export class Barrels implements Hazard {
  /** Static bodies: the hero and enemies walk around them, hero shots hit them. */
  readonly group: Phaser.Physics.Arcade.StaticGroup;
  private readonly game: GameScene;

  constructor(game: GameScene) {
    this.game = game;
    this.group = game.physics.add.staticGroup();
  }

  enter(): void {}

  startWave(wave: number): void {
    this.place(Math.round(barrelCount(wave) * waveMods.hazards)); // Volatile doubles them
  }

  update(): void {}

  clear(): void {
    for (const b of this.group.getChildren().slice()) b.destroy();
  }

  leave(): void {
    this.clear();
  }

  /** A hero shot hit a barrel: the first hit lights the fuse, the second sets it off at once. */
  onShot(s: Shot, b: Phaser.GameObjects.Sprite): void {
    if (!s.active || !b.active) return;
    this.game.projectiles.remove(s);
    const hits = (b.getData('hits') as number) + 1;
    b.setData('hits', hits);
    if (hits >= B.hitsToExplode) {
      this.explode(b);
    } else {
      b.play('barrel-fuse');
      this.game.time.delayedCall(B.fuseMs, () => this.explode(b));
    }
  }

  private place(count: number): void {
    this.clear();
    for (let i = 0; i < count; i++) {
      let spot: [number, number] = [0, 0];
      for (let tries = 0; tries < 30; tries++) {
        spot = this.game.arena.freeSpot(0, B.heroGap);
        if (this.sprites().every((o) => Phaser.Math.Distance.Between(spot[0], spot[1], o.x, o.y) > B.minGap)) break;
      }
      const [x, y] = spot;
      const b = this.game.add.sprite(x, y, 'barrel', 0).setOrigin(0.5, 1).setDepth(DEPTH.actor + y);
      this.game.physics.add.existing(b, true);
      (b.body as Phaser.Physics.Arcade.StaticBody).setSize(10, 7, false).setOffset(3, 9);
      b.setData('hits', 0);
      this.group.add(b);
      b.setAlpha(0);
      this.game.tweens.add({ targets: b, alpha: 1, duration: 300 });
    }
  }

  private explode(b: Phaser.GameObjects.Sprite): void {
    if (!b.active || b.getData('gone')) return;
    b.setData('gone', true);
    const x = b.x;
    const y = b.y - 6;
    b.destroy();
    this.game.effects.burst('explosion', x, y, EXPLOSION_SCALE, DEPTH.explosion);
    this.game.effects.shake(250, 0.01);
    this.game.areaDamage(x, y, B.radius, B.heroDamage, B.enemyDamage, true);
    // chain to the barrels caught in the blast
    for (const other of this.sprites()) {
      if (Phaser.Math.Distance.Between(x, y, other.x, other.y) < B.radius) {
        this.game.time.delayedCall(B.chainDelayMs, () => this.explode(other));
      }
    }
  }

  private sprites(): Phaser.GameObjects.Sprite[] {
    return this.group.getChildren().slice() as Phaser.GameObjects.Sprite[];
  }
}
