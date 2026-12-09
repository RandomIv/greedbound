import Phaser from 'phaser';
import { ARENA, DEPTH } from '../../config.ts';
import { sentinelMove } from '../../logic/guardians.ts';
import { insideEllipse } from '../../logic/combat.ts';
import type { Enemy } from '../Enemies.ts';
import type { GuardianBrain, Guardians } from '../Guardians.ts';
import type { GameScene } from '../../scenes/GameScene.ts';

const SLAM = { radius: 70, squash: 0.7, windupMs: 650, damage: 10, recoverMs: 1300, pauseMs: 2200 };
const ROCKS = {
  count: 3, firstMs: 300, gapMs: 250, flightMs: 900, arcHeight: 60, scatter: [50, 35],
  radius: 14, heroDamage: 8, enemyDamage: 30, recoverMs: 1200, pauseMs: 2000,
};
const SUMMONS = 3; // crawlers

/** Sentinel, guardian of the dirt (wave 5): slams when the hero is close, throws rocks when far, calls up crawlers. */
export class Sentinel implements GuardianBrain {
  private readonly game: GameScene;
  private readonly guardians: Guardians;

  constructor(game: GameScene, guardians: Guardians) {
    this.game = game;
    this.guardians = guardians;
  }

  act(e: Enemy, distance: number): void {
    e.attacks += 1;
    const move = sentinelMove(e.attacks, distance);
    if (move === 'summon') this.guardians.summon(e, 'crawler', SUMMONS);
    else if (move === 'slam') this.slam(e);
    else this.throwRocks(e);
  }

  /** Raise both fists over a red circle, then slam: a shockwave rolls out. */
  private slam(e: Enemy): void {
    this.guardians.windUp(e);
    const x = e.x;
    const y = e.y - 4;
    const ring = this.game.effects.dangerCircle(x, y, SLAM.radius, SLAM.squash, SLAM.windupMs);
    const gen = e.gen;
    this.game.time.delayedCall(SLAM.windupMs, () => {
      ring.destroy();
      if (!this.game.enemies.isLive(e, gen)) return;
      e.setFrame(3);
      this.game.effects.shake(200, 0.008);
      this.game.effects.shockRing(x, y, SLAM.radius, SLAM.squash);
      const player = this.game.player;
      if (insideEllipse(player.x, player.y, x, y, SLAM.radius, SLAM.radius * SLAM.squash)) player.hurt(SLAM.damage);
    });
    this.guardians.recover(e, SLAM.recoverMs, SLAM.pauseMs);
  }

  /** Throw rocks in an arc: the first at the hero, the rest scattered around; red circles show where they land. */
  private throwRocks(e: Enemy): void {
    this.guardians.windUp(e);
    const gen = e.gen;
    for (let i = 0; i < ROCKS.count; i++) {
      this.game.time.delayedCall(ROCKS.firstMs + i * ROCKS.gapMs, () => {
        if (!this.game.enemies.isLive(e, gen)) return;
        const player = this.game.player;
        const sx = i === 0 ? 0 : Phaser.Math.Between(-ROCKS.scatter[0], ROCKS.scatter[0]);
        const sy = i === 0 ? 0 : Phaser.Math.Between(-ROCKS.scatter[1], ROCKS.scatter[1]);
        const tx = Phaser.Math.Clamp(player.x + sx, 12, ARENA.width - 12);
        const ty = Phaser.Math.Clamp(player.y + sy, 20, ARENA.height - 6);
        this.throwRock(e.x, e.y - 50, tx, ty);
      });
    }
    this.guardians.recover(e, ROCKS.recoverMs, ROCKS.pauseMs);
  }

  private throwRock(fromX: number, fromY: number, tx: number, ty: number): void {
    const { tweens, time } = this.game;
    const half = ROCKS.flightMs / 2;
    const mark = this.game.effects.dangerCircle(tx, ty, ROCKS.radius, 0.7, ROCKS.flightMs);
    const rock = this.game.add.image(fromX, fromY, 'deco-dirt', 0).setDepth(DEPTH.projectileArc);
    tweens.add({ targets: rock, x: tx, duration: ROCKS.flightMs, ease: 'Linear' });
    tweens.add({ targets: rock, y: ty - ROCKS.arcHeight, duration: half, ease: 'Quad.out' });
    tweens.add({ targets: rock, y: ty, delay: half, duration: half, ease: 'Quad.in' });
    tweens.add({ targets: rock, angle: 360, duration: ROCKS.flightMs });
    time.delayedCall(ROCKS.flightMs, () => {
      mark.destroy();
      rock.destroy();
      this.game.effects.burst('puff', tx, ty - 4);
      this.game.effects.shake(80, 0.004);
      this.game.areaDamage(tx, ty, ROCKS.radius, ROCKS.heroDamage, ROCKS.enemyDamage, false);
    });
  }
}
