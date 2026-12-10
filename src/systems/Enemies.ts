import Phaser from 'phaser';
import { DEPTH } from '../config.ts';
import { ENEMIES, RUN } from '../data/index.ts';
import { bus } from '../core/events.ts';
import { addHud } from '../core/hud.ts';
import { enemyDamage, enemyHp } from '../logic/scaling.ts';
import { waveMods } from '../logic/contracts.ts';
import { sfx } from '../core/audio.ts';
import type { EnemyDef, EnemyKind } from '../types.ts';
import type { GameScene } from '../scenes/GameScene.ts';

// Regular enemy behaviour. Guardians are steered by the Guardians system.
const BAT_ZIGZAG = { periodMs: 180, strength: 0.9 };
const SPIT = { range: 220, keepAway: 105, comeCloser: 150, releaseMs: 260, speed: 95, damage: 5, cooldownMs: 2200, cooldownRandomMs: 1200 };
const CHARGE = { range: 150, windupMs: 800, speed: 190, runMs: 650, restMs: 500, cooldownMs: 2500 };
const FIRST_ATTACK = { regularMs: 1500, regularRandomMs: 1500, guardianMs: 2000 };
const POOL_SPARE = 20; // guardian summons can go over the spawn cap a little
const FLASH_MS = 70;
const TINT = { hit: 0xffffff, crit: 0xffd84a, burning: 0xffb070, burnTick: 0xff9a3a, eliteGlow: 0xffd84a };
const COIN_SPREAD = { regular: 6, elite: 12, guardian: 26 };
const GUARDIAN_BLAST_REACH = 20; // guardians are big: area damage reaches them from further away

/** How a hit landed, for knockback and the hit flash. */
export interface Hit {
  dirX?: number;
  dirY?: number;
  knockback?: number;
  crit?: boolean;
  tint?: number;
}

/** One enemy, regular or guardian. Reused from a pool, so every field is reset in Enemies.spawn. */
export class Enemy extends Phaser.Physics.Arcade.Sprite {
  kind: EnemyKind = 'crawler';
  hp = 1;
  maxHp = 1;
  damage = 1;
  elite = false;
  /** Goes up each time this pooled sprite is reused, so timers from its last life can tell they are stale. */
  gen = 0;
  /** Random offset of the bat's zigzag. */
  zigzag = 0;
  nextAttack = 0;
  attacking = false;
  /** Warden only: true during the shield bash, when touching the hero throws him back. */
  dashing = false;
  invulnerableUntil = 0;
  /** Guardians: how many special attacks were started (picks the next one). */
  attacks = 0;
  /** Pit Maw: phase 1 to 3. */
  stage: 1 | 2 | 3 = 1;
  burnUntil = 0;
  nextBurnTick = 0;
  /** Last spike thrust that hit this enemy, so one thrust hits once. */
  spikeCycle = -1;
  nextLavaTick = 0;
  shadow!: Phaser.GameObjects.Image;

  get def(): EnemyDef {
    return ENEMIES[this.kind];
  }

  get isGuardian(): boolean {
    return this.def.guardianName !== undefined;
  }
}

/** The enemy pool: spawning, regular enemy behaviour, damage, death and loot. */
export class Enemies {
  readonly group: Phaser.Physics.Arcade.Group;
  private readonly game: GameScene;

  constructor(game: GameScene) {
    this.game = game;
    this.group = game.physics.add.group({ classType: Enemy, maxSize: RUN.maxEnemies + POOL_SPARE });
  }

  get count(): number {
    return this.group.countActive();
  }

  alive(): Enemy[] {
    return (this.group.getChildren() as Enemy[]).filter((e) => e.active);
  }

  /** True if this pooled enemy is still the one a timer was started for. */
  isLive(e: Enemy, gen: number): boolean {
    return e.active && e.gen === gen && !this.game.player.dead;
  }

  /** The point shots aim at: the middle of the body, not the feet. */
  aimY(e: Enemy): number {
    return e.y - e.def.aimY * e.scaleY;
  }

  /** The closest enemy to (x, y) within `range`, not counting ones still fading in. */
  nearest(x: number, y: number, range: number): Enemy | null {
    let best = range;
    let target: Enemy | null = null;
    for (const e of this.alive()) {
      if (e.alpha < 1) continue;
      const d = Phaser.Math.Distance.Between(x, y, e.x, this.aimY(e));
      if (d < best) {
        best = d;
        target = e;
      }
    }
    return target;
  }

  spawn(kind: EnemyKind, x: number, y: number, elite = false): Enemy | null {
    const def = ENEMIES[kind];
    const e = this.group.get(x, y, def.sheet) as Enemy | null;
    if (!e) return null;
    const guardian = def.guardianName !== undefined;
    const wave = this.game.waves.wave;
    const now = this.game.time.now;

    e.gen += 1;
    e.enableBody(true, x, y, true, true);
    e.setTexture(def.sheet).setAlpha(1).setAngle(0).clearTint();
    e.preFX?.clear();
    e.setCollideWorldBounds(true);
    (e.body as Phaser.Physics.Arcade.Body).setImmovable(false);

    e.kind = kind;
    e.elite = elite;
    e.maxHp = guardian ? def.hp : enemyHp(def.hp, wave, elite);
    e.hp = e.maxHp;
    e.damage = guardian ? def.damage : enemyDamage(def.damage, wave);
    e.zigzag = Math.random() * Math.PI * 2;
    e.attacking = false;
    e.dashing = false;
    e.attacks = 0;
    e.stage = 1;
    e.burnUntil = 0;
    e.invulnerableUntil = 0;
    e.nextAttack = now + (guardian ? FIRST_ATTACK.guardianMs : FIRST_ATTACK.regularMs + Math.random() * FIRST_ATTACK.regularRandomMs);

    const grow = elite ? RUN.elite.scale : 1;
    e.setOrigin(0.5, def.feet / def.frame).setScale(grow);
    e.setSize(def.body[0], def.body[1]).setOffset(def.body[2], def.body[3]);
    e.play(def.anim);

    if (!e.shadow) e.shadow = this.game.add.image(x, y, 'shadow').setDepth(DEPTH.flat);
    const [sx, sy, alpha] = def.shadow ?? [1, 1, 1];
    e.shadow.setVisible(def.shadow !== null).setAlpha(alpha).setPosition(x, y).setScale(sx * grow, sy * grow);
    if (elite) e.preFX?.addGlow(TINT.eliteGlow, 3, 0, false, 0.1, 8);

    e.setAlpha(0);
    this.game.tweens.add({ targets: e, alpha: 1, duration: 200 });
    return e;
  }

  /** Put an enemy back in the pool. */
  despawn(e: Enemy): void {
    e.gen += 1;
    this.game.tweens.killTweensOf(e);
    e.removeAllListeners('animationcomplete');
    e.anims.stop();
    e.clearTint();
    e.preFX?.clear();
    e.shadow?.setVisible(false);
    e.disableBody(true, true);
  }

  update(time: number): void {
    const player = this.game.player;
    for (const e of this.alive()) {
      const dx = player.x - e.x;
      const dy = player.y - e.y;
      const dist = Math.hypot(dx, dy) || 1;
      const ux = dx / dist;
      const uy = dy / dist;
      const speed = e.def.speed * waveMods.enemySpeed; // Bloodlust contract

      switch (e.kind) {
        case 'crawler':
        case 'splitter':
          e.setVelocity(ux * speed, uy * speed);
          e.setFlipX(dx < 0);
          break;
        case 'bat': {
          // chase plus a sideways wave
          const side = Math.sin(time / BAT_ZIGZAG.periodMs + e.zigzag) * BAT_ZIGZAG.strength;
          e.setVelocity((ux - uy * side) * speed, (uy + ux * side) * speed);
          break;
        }
        case 'spitter':
          e.setFlipX(dx < 0);
          if (e.attacking) e.setVelocity(0, 0);
          else if (dist > SPIT.comeCloser) e.setVelocity(ux * speed, uy * speed);
          else if (dist < SPIT.keepAway) e.setVelocity(-ux * speed, -uy * speed);
          else e.setVelocity(0, 0);
          if (!e.attacking && time > e.nextAttack && dist < SPIT.range) this.spit(e);
          break;
        case 'brute':
          if (!e.attacking) {
            e.setFlipX(dx < 0);
            e.setVelocity(ux * speed, uy * speed);
            if (time > e.nextAttack && dist < CHARGE.range) this.charge(e, ux, uy);
          }
          break;
        default:
          this.game.guardians.steer(e, time, dist, ux, uy);
      }

      this.burnTick(e, time);
      if (!e.active) continue;
      e.setDepth(DEPTH.actor + e.y);
      e.shadow.setPosition(e.x, e.y);
    }
  }

  /** An enemy touched the hero. */
  touch(e: Enemy): void {
    if (!e.active || e.alpha < 1) return;
    if (e.dashing) this.game.guardians.shieldBashHit(e);
    else this.game.player.hurt(e.damage);
  }

  /** Set an enemy on fire. */
  ignite(e: Enemy): void {
    const now = this.game.time.now;
    e.burnUntil = now + RUN.burn.durationMs;
    e.nextBurnTick = now + RUN.burn.tickMs;
  }

  damage(e: Enemy, amount: number, hit: Hit = {}): void {
    if (!e.active) return;
    e.hp -= amount;
    sfx(this.game, hit.crit ? 'crit' : 'hit');
    e.setTintFill(hit.crit ? TINT.crit : hit.tint ?? TINT.hit);
    const gen = e.gen;
    this.game.time.delayedCall(FLASH_MS, () => {
      if (!this.isLive(e, gen)) return;
      if (e.burnUntil > this.game.time.now) e.setTint(TINT.burning);
      else e.clearTint();
    });
    if (e.isGuardian) {
      this.game.guardians.onDamaged(e);
    } else if (!e.attacking && hit.knockback && hit.dirX !== undefined && hit.dirY !== undefined) {
      const push = e.elite ? hit.knockback * RUN.elite.knockback : hit.knockback;
      e.x += hit.dirX * push;
      e.y += hit.dirY * push;
    }
    if (e.hp <= 0) this.kill(e);
  }

  /** Damage every enemy in a circle. Guardians only if `hitsGuardians`. */
  damageInRadius(x: number, y: number, radius: number, amount: number, hitsGuardians: boolean): void {
    for (const e of this.alive()) {
      if (e.isGuardian && !hitsGuardians) continue;
      const reach = radius + (e.isGuardian ? GUARDIAN_BLAST_REACH : 0);
      if (Phaser.Math.Distance.Between(x, y, e.x, e.y) < reach) this.damage(e, amount);
    }
  }

  /** Kill an enemy: effects, coins, events. A splitter tears in two unless `split` is false. */
  kill(e: Enemy, split = true): void {
    if (!e.active) return;
    const { x, y, kind, elite, isGuardian, def } = e;
    const fx = this.game.effects;
    if (isGuardian) {
      // a chain of blasts over the body
      for (let i = 0; i < 5; i++) {
        this.game.time.delayedCall(i * 140, () => fx.burst('explosion', x + Phaser.Math.Between(-18, 18), y - Phaser.Math.Between(8, 44)));
      }
      fx.shake(500, 0.012);
    } else {
      fx.burst('puff', x, y - 10, elite ? RUN.elite.scale : 1);
    }

    const coins = elite ? RUN.elite.coins : def.coins;
    const spread = isGuardian ? COIN_SPREAD.guardian : elite ? COIN_SPREAD.elite : COIN_SPREAD.regular;
    for (let i = 0; i < coins; i++) {
      this.game.coins.drop(x + Phaser.Math.Between(-spread, spread), y + Phaser.Math.Between(-spread / 2, spread / 2));
    }

    this.despawn(e);
    addHud(this.game.registry, 'kills', 1);
    bus.emit('enemyKilled', kind, elite, x, y);
    if (elite) bus.emit('eliteKilled', x, y);

    if (kind === 'splitter' && split) {
      this.spawn('crawler', x - 8, y)?.setAlpha(1);
      this.spawn('crawler', x + 8, y)?.setAlpha(1);
    }
    if (isGuardian) this.game.guardians.onKilled(e);
  }

  /** Wave over: everything vanishes in a puff, no loot. */
  clear(): void {
    for (const e of this.alive()) {
      this.game.effects.burst('puff', e.x, e.y - 10);
      this.despawn(e);
    }
  }

  /** The guardian fell: everything else dies with it (with loot, no splitting). */
  crumble(): void {
    for (const e of this.alive()) this.kill(e, false);
  }

  private burnTick(e: Enemy, time: number): void {
    if (e.burnUntil > time && time >= e.nextBurnTick) {
      e.nextBurnTick = time + RUN.burn.tickMs;
      this.damage(e, RUN.burn.damage, { tint: TINT.burnTick });
      if (!e.active) return;
    }
    if (e.burnUntil > 0 && e.burnUntil <= time) {
      e.burnUntil = 0;
      e.clearTint();
    }
  }

  /** Spitter: open wide and spit an acid glob at the hero. */
  private spit(e: Enemy): void {
    sfx(this.game, 'spit');
    e.attacking = true;
    e.play('spitter-spit');
    const gen = e.gen;
    // the glob leaves on the open-mouth frame
    this.game.time.delayedCall(SPIT.releaseMs, () => {
      if (!this.isLive(e, gen)) return;
      const player = this.game.player;
      const dir = e.flipX ? -1 : 1;
      const damage = enemyDamage(SPIT.damage, this.game.waves.wave);
      this.game.projectiles.fireEnemyShotAt('acid', e.x + dir * 10, e.y - 10, player.x, player.y - 6, SPIT.speed, damage);
    });
    e.once('animationcomplete', () => {
      if (!this.isLive(e, gen)) return;
      e.attacking = false;
      e.nextAttack = this.game.time.now + SPIT.cooldownMs + Math.random() * SPIT.cooldownRandomMs;
      e.play('spitter-idle');
    });
  }

  /** Brute: crouch and snort, then run in a straight line. */
  private charge(e: Enemy, ux: number, uy: number): void {
    sfx(this.game, 'charge');
    e.attacking = true;
    e.setVelocity(0, 0);
    e.play('brute-wind');
    const gen = e.gen;
    const time = this.game.time;
    time.delayedCall(CHARGE.windupMs, () => {
      if (!this.isLive(e, gen)) return;
      e.play('brute-charge');
      e.setVelocity(ux * CHARGE.speed, uy * CHARGE.speed);
      time.delayedCall(CHARGE.runMs, () => {
        if (!this.isLive(e, gen)) return;
        e.setVelocity(0, 0);
        e.play('brute-walk');
        time.delayedCall(CHARGE.restMs, () => {
          if (!this.isLive(e, gen)) return;
          e.attacking = false;
          e.nextAttack = time.now + CHARGE.cooldownMs;
        });
      });
    });
  }
}
