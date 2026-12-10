import Phaser from 'phaser';
import { ARENA, DEPTH } from '../../config.ts';
import { HAZARDS } from '../../data/index.ts';
import { lavaPoolCount } from '../../logic/scaling.ts';
import { waveMods } from '../../logic/contracts.ts';
import { sfx } from '../../core/audio.ts';
import { insideEllipse } from '../../logic/combat.ts';
import type { Hazard } from '../Hazards.ts';
import type { GameScene } from '../../scenes/GameScene.ts';

const L = HAZARDS.lava;
const LAVA_SCALE = 1.4;
const ENEMY_TICK_MS = 450;
const NEAR_HERO = { x: 70, y: 50 };

interface Pool {
  x: number;
  y: number;
  burning: boolean;
  endsAt: number; // end of the warning, then end of the burn
  nextTick: number;
  warning: Phaser.GameObjects.Graphics;
  lava: Phaser.GameObjects.Sprite | null;
}

/** Lava pools (the volcano): a glowing ring as a warning, then lava that burns everyone inside. */
export class LavaPools implements Hazard {
  private readonly game: GameScene;
  private pools: Pool[] = [];
  private nextOpen = 0;

  constructor(game: GameScene) {
    this.game = game;
  }

  enter(): void {}

  startWave(_wave: number, time: number): void {
    this.nextOpen = time + L.firstOpenMs;
  }

  update(time: number): void {
    // lava opens on its own on regular waves; on the guardian wave only the Pit Maw's acid rain makes it
    const waves = this.game.waves;
    if (waves.phase === 'fight' && time > this.nextOpen && this.pools.length < lavaPoolCount(waves.wave) * waveMods.hazards) {
      this.nextOpen = time + L.openEveryMs / waveMods.hazards;
      this.openRandom();
    }
    for (const p of this.pools.slice()) this.updatePool(p, time);
  }

  /** Open a pool at (x, y): warning first, then lava. */
  open(x: number, y: number): void {
    if (!this.game.isPlaying()) return;
    const warning = this.game.add.graphics().setDepth(DEPTH.floorMark);
    warning.fillStyle(0xff6a2a, 0.15).fillEllipse(x, y, L.rx * 2, L.ry * 2);
    warning.lineStyle(1, 0xffb347, 0.9).strokeEllipse(x, y, L.rx * 2, L.ry * 2);
    this.game.tweens.add({ targets: warning, alpha: 0.35, duration: 250, yoyo: true, repeat: 2 });
    this.pools.push({ x, y, burning: false, endsAt: this.game.time.now + L.warningMs, nextTick: 0, warning, lava: null });
  }

  clear(): void {
    for (const p of this.pools) this.close(p);
    this.pools = [];
  }

  leave(): void {
    this.clear();
  }

  /** Mostly near the hero, sometimes anywhere. */
  private openRandom(): void {
    const player = this.game.player;
    const near = Math.random() < L.nearHeroChance;
    const x = near ? player.x + Phaser.Math.Between(-NEAR_HERO.x, NEAR_HERO.x) : Phaser.Math.Between(30, ARENA.width - 30);
    const y = near ? player.y + Phaser.Math.Between(-NEAR_HERO.y, NEAR_HERO.y) : Phaser.Math.Between(30, ARENA.height - 20);
    this.open(Phaser.Math.Clamp(x, 30, ARENA.width - 30), Phaser.Math.Clamp(y, 30, ARENA.height - 20));
  }

  private updatePool(p: Pool, time: number): void {
    if (!p.burning && time >= p.endsAt) {
      p.burning = true;
      sfx(this.game, 'lava');
      p.warning.setVisible(false);
      p.lava = this.game.add.sprite(p.x, p.y, 'lava').setDepth(DEPTH.floorMark).setScale(LAVA_SCALE).play('lava').setAlpha(0);
      this.game.tweens.add({ targets: p.lava, alpha: 1, duration: 200 });
      p.endsAt = time + L.burnMs;
      p.nextTick = time;
    } else if (p.burning && time >= p.endsAt) {
      this.close(p);
      this.pools.splice(this.pools.indexOf(p), 1);
      return;
    }
    if (!p.burning || time < p.nextTick) return;
    p.nextTick = time + L.tickMs;

    const player = this.game.player;
    if (insideEllipse(player.x, player.y, p.x, p.y, L.rx, L.ry)) player.hurt(L.damagePerTick);
    for (const e of this.game.enemies.alive()) {
      if (e.def.aboveFloor || e.nextLavaTick >= time) continue;
      if (insideEllipse(e.x, e.y, p.x, p.y, L.rx, L.ry)) {
        e.nextLavaTick = time + ENEMY_TICK_MS;
        this.game.enemies.damage(e, L.damagePerTick, { tint: 0xff6a2a });
      }
    }
  }

  private close(p: Pool): void {
    p.warning.destroy();
    const lava = p.lava;
    if (lava) this.game.tweens.add({ targets: lava, alpha: 0, duration: 400, onComplete: () => lava.destroy() });
  }
}
