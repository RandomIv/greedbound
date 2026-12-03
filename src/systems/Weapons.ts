import Phaser from 'phaser';
import { DEPTH } from '../config.ts';
import type { WeaponDef } from '../types.ts';
import { sfx } from '../core/audio.ts';
import type { Enemy } from './Enemies.ts';
import type { Shot } from './Projectiles.ts';
import type { GameScene } from '../scenes/GameScene.ts';

const EXTRA_SHOT_SPREAD = 0.12; // radians between extra bullets on single-shot guns
const PELLET_JITTER = 0.08;
const SHOT_BOX = 5;

/** The hero's one weapon: finds the nearest enemy in range, fires on its own, and resolves bullet hits. */
export class Weapons {
  readonly def: WeaponDef;
  private readonly game: GameScene;
  private nextFire = 0;

  constructor(game: GameScene, def: WeaponDef) {
    this.game = game;
    this.def = def;
  }

  update(time: number): void {
    const { player, enemies } = this.game;
    if (time < this.nextFire || !this.game.waves.fighting || player.locked) return;
    const w = this.def;
    const range = w.range * player.stat('range');
    const target = enemies.nearest(player.x, player.y, range);
    if (!target) return;

    this.nextFire = time + w.cooldown / player.stat('attackSpeed');
    player.aimAt(target.x, time);
    const dir = player.facing;
    const gx = player.x + dir * player.def.muzzle[0];
    const gy = player.y + player.def.muzzle[1];
    const aim = Phaser.Math.Angle.Between(gx, gy, target.x, enemies.aimY(target));
    const count = w.pellets + Math.round(player.stat('projectiles'));
    const shotgun = w.pellets > 1;
    // the shotgun fans its pellets; extra bullets on the other guns spread a little
    const spread = shotgun ? w.spread : EXTRA_SHOT_SPREAD * (count - 1);
    const life = (range / w.speed) * 1000;
    for (let i = 0; i < count; i++) {
      const offset = count > 1 ? -spread / 2 + (spread * i) / (count - 1) : 0;
      const jitter = shotgun ? (Math.random() - 0.5) * PELLET_JITTER : 0;
      this.fire(gx, gy, aim + offset + jitter, shotgun ? life * (0.85 + Math.random() * 0.15) : life);
    }
    this.game.effects.burst('flash', gx + dir * 3, gy, 1, DEPTH.muzzle).setFlipX(dir < 0);
    sfx(this.game, `shot-${w.sprite}`);
  }

  /** A hero shot touched an enemy. */
  onHit(s: Shot, e: Enemy): void {
    if (!s.active || !e.active || s.hits.has(e)) return;
    s.hits.add(e);
    const vx = s.body!.velocity.x;
    const vy = s.body!.velocity.y;
    s.pierceLeft -= 1;
    if (s.pierceLeft <= 0) this.game.projectiles.remove(s);
    const enemies = this.game.enemies;
    if (this.game.time.now < e.invulnerableUntil) return;
    if (s.burn > 0 && Math.random() < s.burn) enemies.ignite(e);
    const len = Math.hypot(vx, vy) || 1;
    enemies.damage(e, s.damage, { dirX: vx / len, dirY: vy / len, knockback: s.knockback, crit: s.crit });
  }

  private fire(x: number, y: number, angle: number, life: number): void {
    const w = this.def;
    const player = this.game.player;
    const s = this.game.projectiles.takeHeroShot(x, y, w.sprite);
    if (!s) return;
    s.setTexture(w.sprite).play(w.anim).setDepth(DEPTH.playerShot);
    s.setRotation(w.rotate ? angle : 0);
    s.setSize(SHOT_BOX, SHOT_BOX);
    s.crit = Math.random() < player.stat('crit');
    s.damage = w.damage * player.stat('damage') * (s.crit ? 2 : 1);
    s.pierceLeft = w.pierce + Math.round(player.stat('pierce'));
    s.knockback = w.knockback;
    s.burn = player.stat('burn');
    s.hits.clear();
    s.expiresAt = this.game.time.now + life;
    s.setTint(s.crit ? 0xfff3b0 : 0xffffff);
    s.setVelocity(Math.cos(angle) * w.speed, Math.sin(angle) * w.speed);
  }
}
