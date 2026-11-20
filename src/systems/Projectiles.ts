import Phaser from 'phaser';
import { DEPTH } from '../config.ts';
import type { Enemy } from './Enemies.ts';
import type { GameScene } from '../scenes/GameScene.ts';

const POOL_SIZE = 300;
const ENEMY_SHOT_LIFE_MS = 4000;

export type EnemyShotKey = 'acid' | 'rune';

/** One bullet, pellet, acid glob or rune bolt. Reused from a pool. */
export class Shot extends Phaser.Physics.Arcade.Sprite {
  damage = 1;
  pierceLeft = 1;
  knockback = 0;
  crit = false;
  burn = 0; // chance to set the enemy on fire
  expiresAt = 0;
  /** Enemies this shot already hit, so a piercing shot hits each one once. */
  readonly hits = new Set<Enemy>();
}

/** The two pools of shots: the hero's and the enemies'. Shots expire on their own after their range. */
export class Projectiles {
  readonly heroShots: Phaser.Physics.Arcade.Group;
  readonly enemyShots: Phaser.Physics.Arcade.Group;
  private readonly game: GameScene;

  constructor(game: GameScene) {
    this.game = game;
    this.heroShots = game.physics.add.group({ classType: Shot, maxSize: POOL_SIZE });
    this.enemyShots = game.physics.add.group({ classType: Shot, maxSize: POOL_SIZE });
  }

  /** Take a hero shot from the pool, placed at (x, y). Null when the pool is used up. */
  takeHeroShot(x: number, y: number, key: string): Shot | null {
    const s = this.heroShots.get(x, y, key) as Shot | null;
    if (!s) return null;
    s.enableBody(true, x, y, true, true);
    return s;
  }

  /** An enemy shot (acid glob or rune bolt) flying at `angle`. */
  fireEnemyShot(key: EnemyShotKey, x: number, y: number, angle: number, speed: number, damage: number, life = ENEMY_SHOT_LIFE_MS): void {
    const s = this.enemyShots.get(x, y, key) as Shot | null;
    if (!s) return;
    s.enableBody(true, x, y, true, true);
    s.setTexture(key).play(key).setDepth(DEPTH.enemyShot).setRotation(0);
    s.setSize(6, 6);
    s.damage = damage;
    s.expiresAt = this.game.time.now + life;
    s.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
  }

  /** An enemy shot aimed at a point. */
  fireEnemyShotAt(key: EnemyShotKey, x: number, y: number, tx: number, ty: number, speed: number, damage: number): void {
    this.fireEnemyShot(key, x, y, Phaser.Math.Angle.Between(x, y, tx, ty), speed, damage);
  }

  remove(s: Shot): void {
    s.disableBody(true, true);
  }

  clearEnemyShots(): void {
    for (const s of this.enemyShots.getChildren()) if (s.active) this.remove(s as Shot);
  }

  clearAll(): void {
    for (const s of this.heroShots.getChildren()) if (s.active) this.remove(s as Shot);
    this.clearEnemyShots();
  }

  update(time: number): void {
    for (const group of [this.heroShots, this.enemyShots]) {
      for (const obj of group.getChildren()) {
        const s = obj as Shot;
        if (s.active && time > s.expiresAt) this.remove(s);
      }
    }
  }
}
