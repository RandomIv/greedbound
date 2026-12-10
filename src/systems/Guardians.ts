import Phaser from 'phaser';
import { sfx } from '../core/audio.ts';
import { ARENA } from '../config.ts';
import { bus } from '../core/events.ts';
import { setHud } from '../core/hud.ts';
import type { EnemyKind, GuardianKind } from '../types.ts';
import type { Enemy } from './Enemies.ts';
import type { GameScene } from '../scenes/GameScene.ts';
import { Sentinel } from './guardians/Sentinel.ts';
import { Warden } from './guardians/Warden.ts';
import { Maw } from './guardians/Maw.ts';

const ARRIVAL_MARK = 14; // size of the red cross where a guardian appears
const MAW_SHOVE = 110; // the Pit Maw bursting out throws the hero this far
const SUMMON = { reach: [50, 34], recoverMs: 900, pauseMs: 2000 };

/** One guardian's attacks. */
export interface GuardianBrain {
  /** Pick and start the next special attack. */
  act(e: Enemy, distance: number, ux: number, uy: number): void;
}

/**
 * The guardian fights on waves 5, 10 and 15: bringing the guardian in, steering it, its health bar,
 * and the moves all three share. Each guardian's own attacks are in src/systems/guardians/.
 */
export class Guardians {
  /** The guardian of this wave, while it is alive. */
  current: Enemy | null = null;
  private readonly game: GameScene;
  private readonly sentinel: Sentinel;
  private readonly warden: Warden;
  private readonly maw: Maw;

  constructor(game: GameScene) {
    this.game = game;
    this.sentinel = new Sentinel(game, this);
    this.warden = new Warden(game, this);
    this.maw = new Maw(game, this);
  }

  /** Mark the spot, then bring the guardian in: away from the hero, or the Pit Maw in the middle. */
  arrive(kind: GuardianKind): void {
    sfx(this.game, 'roar');
    const player = this.game.player;
    const x = ARENA.width / 2;
    const y = kind === 'maw' ? ARENA.height / 2 + 8 : Phaser.Math.Clamp(player.y < ARENA.height / 2 ? ARENA.height - 90 : 110, 80, ARENA.height - 40);
    this.game.effects.spawnMark(x, y, ARRIVAL_MARK, () => {
      if (kind === 'maw') player.shove(x, y - 10, MAW_SHOVE);
      const e = this.game.enemies.spawn(kind, x, y);
      if (!e) return;
      if (kind === 'maw') this.maw.rise(e);
      this.current = e;
      setHud(this.game.registry, { guardianName: e.def.guardianName, guardianHp: e.hp, guardianMax: e.maxHp });
    });
  }

  /** Every frame, from Enemies.update. The Pit Maw stays put; the others walk at the hero between attacks. */
  steer(e: Enemy, time: number, distance: number, ux: number, uy: number): void {
    if (e.kind === 'maw') {
      e.setVelocity(0, 0);
      if (!e.attacking && time > e.nextAttack && time > e.invulnerableUntil) this.maw.act(e);
      return;
    }
    if (e.attacking) return;
    e.setVelocity(ux * e.def.speed, uy * e.def.speed);
    if (time > e.nextAttack) this.brain(e).act(e, distance, ux, uy);
  }

  onDamaged(e: Enemy): void {
    if (e === this.current) setHud(this.game.registry, { guardianHp: Math.max(0, e.hp) });
    if (e.kind === 'maw' && e.hp > 0) this.maw.checkStage(e);
  }

  onKilled(e: Enemy): void {
    if (e !== this.current) return;
    const kind = e.kind as GuardianKind;
    this.current = null;
    bus.emit('guardianDown', kind);
    setHud(this.game.registry, { guardianName: '', guardianHp: 0, guardianMax: 0 });
    this.game.waves.guardianDefeated(kind);
  }

  /** The Warden's dashing shield hit the hero. */
  shieldBashHit(e: Enemy): void {
    this.warden.bashHit(e);
  }

  /** Test shortcut: kill the guardian at once. */
  skip(): void {
    if (this.current) this.game.enemies.kill(this.current);
  }

  // ---------- moves the guardians share ----------

  /** Stop and take the wind-up pose (frame 2 of every guardian sheet). */
  windUp(e: Enemy): void {
    e.attacking = true;
    e.setVelocity(0, 0);
    e.anims.stop();
    e.setFrame(2);
  }

  /** The attack ends after `ms`: back to idle; the next attack can start `pause` ms later. */
  recover(e: Enemy, ms: number, pause: number): void {
    const gen = e.gen;
    this.game.time.delayedCall(ms, () => {
      if (!this.game.enemies.isLive(e, gen)) return;
      e.play(`${e.kind}-idle`);
      e.attacking = false;
      e.dashing = false;
      e.nextAttack = this.game.time.now + pause;
    });
  }

  /** Call up enemies around the guardian (red crosses first). */
  summon(e: Enemy, kind: EnemyKind, count: number, elite = false): void {
    sfx(this.game, 'summon');
    this.windUp(e);
    this.game.effects.shake(400, 0.004);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.random();
      const x = Phaser.Math.Clamp(e.x + Math.cos(a) * SUMMON.reach[0], 20, ARENA.width - 20);
      const y = Phaser.Math.Clamp(e.y + Math.sin(a) * SUMMON.reach[1], 24, ARENA.height - 10);
      this.game.effects.spawnMark(x, y, elite ? 7 : 4, () => this.game.enemies.spawn(kind, x, y, elite));
    }
    this.recover(e, SUMMON.recoverMs, SUMMON.pauseMs);
  }

  private brain(e: Enemy): GuardianBrain {
    return e.kind === 'warden' ? this.warden : this.sentinel;
  }
}
