import Phaser from 'phaser';
import { ARENA, DEPTH } from '../../config.ts';
import { announce } from '../../core/hud.ts';
import { mawMove, mawStage } from '../../logic/guardians.ts';
import { insideLane } from '../../logic/combat.ts';
import type { RegularKind } from '../../types.ts';
import type { Enemy } from '../Enemies.ts';
import type { GuardianBrain, Guardians } from '../Guardians.ts';
import type { GameScene } from '../../scenes/GameScene.ts';

const RISE = { invulnerableMs: 1100, shakeMs: 900 };
const PAUSE = { calm: 2000, enraged: 1300 }; // between attacks; enraged = phase 3
const ACID_RING = { shots: 12, shotsEnraged: 16, speed: 70, damage: 6, turn: 0.26, recoverMs: 1000 };
const BITE = { length: 140, width: 30, windupMs: 800, damage: 12, lunge: [22, 14], recoverMs: 1300 };
const RAIN = { globs: 4, globsEnraged: 5, scatter: [90, 60], height: 160, flightMs: 700, recoverMs: 1000 };
const SUMMON = { kinds: ['crawler', 'spitter', 'brute'] as RegularKind[], count: 2 }; // elites
const STAGE_NEWS = { 2: 'The Pit Maw rages', 3: 'The Pit Maw calls the deep' };

/**
 * Pit Maw, guardian of the volcano (wave 15). It sits in the pit and does not move. Three phases (GDD):
 * acid rings and bites; below 66% HP acid rain that leaves lava; below 33% it calls elites and attacks faster.
 */
export class Maw implements GuardianBrain {
  private readonly game: GameScene;
  private readonly guardians: Guardians;

  constructor(game: GameScene, guardians: Guardians) {
    this.game = game;
    this.guardians = guardians;
  }

  /** It bursts out of the floor: cannot be hurt while rising, then settles into its idle pose. */
  rise(e: Enemy): void {
    (e.body as Phaser.Physics.Arcade.Body).setImmovable(true);
    e.invulnerableUntil = this.game.time.now + RISE.invulnerableMs;
    const gen = e.gen;
    e.once('animationcomplete', () => this.game.enemies.isLive(e, gen) && e.play('maw-idle'));
    this.game.effects.shake(RISE.shakeMs, 0.006);
  }

  act(e: Enemy): void {
    e.attacks += 1;
    const pause = e.stage === 3 ? PAUSE.enraged : PAUSE.calm;
    switch (mawMove(e.stage, e.attacks)) {
      case 'ring':
        this.acidRing(e, pause);
        break;
      case 'bite':
        this.bite(e, pause);
        break;
      case 'rain':
        this.acidRain(e, pause);
        break;
      case 'summon':
        this.guardians.summon(e, SUMMON.kinds[Phaser.Math.Between(0, SUMMON.kinds.length - 1)], SUMMON.count, true);
    }
  }

  /** After a hit: move to the next phase when HP drops low enough. */
  checkStage(e: Enemy): void {
    const stage = mawStage(e.hp / e.maxHp);
    if (stage === e.stage) return;
    e.stage = stage;
    this.game.effects.shake(700, 0.01);
    if (stage !== 1) announce(this.game.registry, STAGE_NEWS[stage]);
    e.nextAttack = Math.min(e.nextAttack, this.game.time.now + 600);
  }

  /** Roar and spray a ring of acid. */
  private acidRing(e: Enemy, pause: number): void {
    e.attacking = true;
    e.play('maw-roar');
    this.game.effects.shake(300, 0.005);
    const n = e.stage === 3 ? ACID_RING.shotsEnraged : ACID_RING.shots;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + e.attacks * ACID_RING.turn;
      this.game.projectiles.fireEnemyShot('acid', e.x, e.y - 34, a, ACID_RING.speed, ACID_RING.damage);
    }
    this.guardians.recover(e, ACID_RING.recoverMs, pause);
  }

  /** A red lane towards the hero, then the jaws lunge down it. */
  private bite(e: Enemy, pause: number): void {
    e.attacking = true;
    const ox = e.x;
    const oy = e.y - 14;
    const player = this.game.player;
    const angle = Phaser.Math.Angle.Between(ox, oy, player.x, player.y);
    const lane = this.game.effects.dangerLane(ox, oy, angle, BITE.length, BITE.width);
    const gen = e.gen;
    this.game.time.delayedCall(BITE.windupMs, () => {
      lane.destroy();
      if (!this.game.enemies.isLive(e, gen)) return;
      e.play('maw-roar');
      const lunge = { x: ox + Math.cos(angle) * BITE.lunge[0], y: e.y + Math.sin(angle) * BITE.lunge[1] };
      this.game.tweens.add({ targets: e, ...lunge, duration: 120, yoyo: true, ease: 'Quad.out' });
      this.game.effects.shake(200, 0.01);
      if (insideLane(player.x, player.y, ox, oy, angle, BITE.length, BITE.width / 2 + 4)) player.hurt(BITE.damage);
    });
    this.guardians.recover(e, BITE.recoverMs, pause);
  }

  /** Spit acid high into the air; where it lands, lava pools open. */
  private acidRain(e: Enemy, pause: number): void {
    e.attacking = true;
    e.play('maw-roar');
    this.game.effects.shake(300, 0.005);
    const player = this.game.player;
    const { tweens, time } = this.game;
    const half = RAIN.flightMs / 2;
    const count = e.stage === 3 ? RAIN.globsEnraged : RAIN.globs;
    for (let i = 0; i < count; i++) {
      const sx = i === 0 ? 0 : Phaser.Math.Between(-RAIN.scatter[0], RAIN.scatter[0]);
      const sy = i === 0 ? 0 : Phaser.Math.Between(-RAIN.scatter[1], RAIN.scatter[1]);
      const tx = Phaser.Math.Clamp(player.x + sx, 24, ARENA.width - 24);
      const ty = Phaser.Math.Clamp(player.y + sy, 24, ARENA.height - 12);
      const glob = this.game.add.sprite(e.x, e.y - 40, 'acid').play('acid').setDepth(DEPTH.projectileArc).setScale(1.5);
      tweens.add({ targets: glob, x: tx, duration: RAIN.flightMs });
      tweens.add({ targets: glob, y: e.y - RAIN.height, duration: half, ease: 'Quad.out' });
      tweens.add({ targets: glob, y: ty, delay: half, duration: half, ease: 'Quad.in', onComplete: () => glob.destroy() });
      time.delayedCall(RAIN.flightMs, () => this.game.hazards.lava.open(tx, ty));
    }
    this.guardians.recover(e, RAIN.recoverMs, pause);
  }
}
