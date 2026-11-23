import { wardenMove } from '../../logic/guardians.ts';
import type { Enemy } from '../Enemies.ts';
import type { GuardianBrain, Guardians } from '../Guardians.ts';
import type { GameScene } from '../../scenes/GameScene.ts';

const BASH = { windupMs: 600, speed: 210, dashMs: 450, damage: 10, throwBack: 90, recoverMs: 1250, pauseMs: 1800 };
const RUNES = { bursts: 3, perBurst: 12, firstMs: 250, gapMs: 260, speed: 80, damage: 6, lifeMs: 5000, turnPerBurst: 0.18, turnPerAttack: 0.3, recoverMs: 1200, pauseMs: 1800 };
const SUMMONS = 4; // bats

/** Warden, guardian of the caves (wave 10): shield bash when close, a spinning ring of rune bolts, bats from the dark. */
export class Warden implements GuardianBrain {
  private readonly game: GameScene;
  private readonly guardians: Guardians;

  constructor(game: GameScene, guardians: Guardians) {
    this.game = game;
    this.guardians = guardians;
  }

  act(e: Enemy, distance: number, ux: number, uy: number): void {
    e.attacks += 1;
    const move = wardenMove(e.attacks, distance);
    if (move === 'summon') this.guardians.summon(e, 'bat', SUMMONS);
    else if (move === 'runes') this.runeRing(e);
    else this.bash(e, ux, uy);
  }

  /** The dashing shield hit the hero: damage and a throw. */
  bashHit(e: Enemy): void {
    this.game.player.hurt(BASH.damage);
    this.game.player.shove(e.x, e.y - 10, BASH.throwBack);
  }

  /** Pull the shield back, then rush forward behind it. */
  private bash(e: Enemy, ux: number, uy: number): void {
    this.guardians.windUp(e);
    const gen = e.gen;
    const enemies = this.game.enemies;
    this.game.time.delayedCall(BASH.windupMs, () => {
      if (!enemies.isLive(e, gen)) return;
      e.setFrame(3);
      e.dashing = true;
      e.setVelocity(ux * BASH.speed, uy * BASH.speed);
      this.game.effects.shake(120, 0.004);
      this.game.time.delayedCall(BASH.dashMs, () => {
        if (!enemies.isLive(e, gen)) return;
        e.setVelocity(0, 0);
        e.dashing = false;
      });
    });
    this.guardians.recover(e, BASH.recoverMs, BASH.pauseMs);
  }

  /** Plant the shield and send out turning rings of rune bolts. */
  private runeRing(e: Enemy): void {
    this.guardians.windUp(e);
    const gen = e.gen;
    for (let k = 0; k < RUNES.bursts; k++) {
      this.game.time.delayedCall(RUNES.firstMs + k * RUNES.gapMs, () => {
        if (!this.game.enemies.isLive(e, gen)) return;
        this.game.effects.shake(80, 0.003);
        for (let i = 0; i < RUNES.perBurst; i++) {
          const a = (i / RUNES.perBurst) * Math.PI * 2 + k * RUNES.turnPerBurst + e.attacks * RUNES.turnPerAttack;
          this.game.projectiles.fireEnemyShot('rune', e.x, e.y - 26, a, RUNES.speed, RUNES.damage, RUNES.lifeMs);
        }
      });
    }
    this.guardians.recover(e, RUNES.recoverMs, RUNES.pauseMs);
  }
}
