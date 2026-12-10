import Phaser from 'phaser';
import { ARENA, DEPTH } from '../config.ts';
import { RUN } from '../data/index.ts';
import { bus } from '../core/events.ts';
import { setHud } from '../core/hud.ts';
import { getStat } from '../logic/stats.ts';
import { damageTaken } from '../logic/combat.ts';
import type { HeroDef, StatName } from '../types.ts';
import type { GameScene } from '../scenes/GameScene.ts';

const AIM_HOLD_MS = 350; // after a shot the hero keeps facing the target this long
const REGEN_TICK_MS = 1000;
const FALL = { startY: 40, landY: 100, ms: 450 }; // below the middle, so no guardian rises under the hero
const SHOVE_MS = 260;

/** The hero: walking, facing, health, regeneration, getting hurt and dying. Shooting is in Weapons. */
export class Player {
  readonly def: HeroDef;
  readonly sprite: Phaser.Physics.Arcade.Sprite;
  hp: number;
  dead = false;
  /** While falling or being thrown the hero cannot walk, shoot or get hurt. */
  locked = false;

  private readonly game: GameScene;
  private readonly shadow: Phaser.GameObjects.Image;
  private readonly keys: Record<string, Phaser.Input.Keyboard.Key>;
  private invulnerableUntil = 0;
  private nextRegen = 0;
  private aimUntil = 0;

  constructor(game: GameScene, def: HeroDef) {
    this.game = game;
    this.def = def;
    this.shadow = game.add.image(0, 0, 'shadow').setDepth(DEPTH.flat).setScale(0.75, 1);
    this.sprite = game.physics.add.sprite(ARENA.width / 2, ARENA.height / 2, def.sheet).play(`${def.sheet}-idle`);
    this.sprite.setOrigin(0.5, 30 / 32).setSize(10, 7).setOffset(11, 23).setCollideWorldBounds(true);
    this.keys = game.input.keyboard!.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT') as Record<string, Phaser.Input.Keyboard.Key>;
    this.hp = this.stat('maxHp');
  }

  get x(): number {
    return this.sprite.x;
  }

  get y(): number {
    return this.sprite.y;
  }

  /** 1 when facing right, -1 when facing left. */
  get facing(): number {
    return this.sprite.flipX ? -1 : 1;
  }

  stat(name: StatName): number {
    return getStat(this.def, name);
  }

  isNear(x: number, y: number, radius: number): boolean {
    return Phaser.Math.Distance.Between(x, y, this.x, this.y) < radius;
  }

  update(time: number): void {
    const k = this.keys;
    let vx = (k.D.isDown || k.RIGHT.isDown ? 1 : 0) - (k.A.isDown || k.LEFT.isDown ? 1 : 0);
    let vy = (k.S.isDown || k.DOWN.isDown ? 1 : 0) - (k.W.isDown || k.UP.isDown ? 1 : 0);
    const len = Math.hypot(vx, vy);
    if (len > 0) {
      vx /= len;
      vy /= len;
    }
    const speed = this.locked ? 0 : this.stat('speed');
    this.sprite.setVelocity(vx * speed, vy * speed);
    // face where you walk, unless you just fired: then keep facing the target
    if (vx !== 0 && time > this.aimUntil) this.sprite.setFlipX(vx < 0);
    this.sprite.play(`${this.def.sheet}-${len > 0 ? 'walk' : 'idle'}`, true);
    this.sprite.setDepth(DEPTH.actor + this.y);
    this.shadow.setPosition(this.x, this.y);

    const regen = this.stat('regen');
    if (regen > 0 && time > this.nextRegen && this.game.waves.fighting) {
      this.nextRegen = time + REGEN_TICK_MS;
      this.heal(regen);
    }
  }

  /** Turn towards a target for a moment (called when the weapon fires). */
  aimAt(x: number, time: number): void {
    this.sprite.setFlipX(x < this.x);
    this.aimUntil = time + AIM_HOLD_MS;
  }

  heal(amount: number): void {
    this.hp = Math.min(this.stat('maxHp'), this.hp + amount);
    setHud(this.game.registry, { hp: this.hp });
  }

  /** Max HP went up (an upgrade): heal by the same amount and update the bar. */
  maxHpRaised(by: number): void {
    const maxHp = this.stat('maxHp');
    this.hp = Math.min(maxHp, this.hp + by);
    setHud(this.game.registry, { hp: this.hp, maxHp });
  }

  hurt(amount: number): void {
    const time = this.game.time.now;
    if (this.dead || this.locked || this.game.waves.phase === 'won' || time < this.invulnerableUntil) return;
    this.invulnerableUntil = time + RUN.heroInvulnerableMs;
    // Aegis shrine eats the hit
    if (this.game.shrines.absorbHit()) return;
    const dealt = damageTaken(amount * this.stat('damageTaken'), this.stat('armor')); // Glass Cannon
    this.hp = Math.max(0, this.hp - dealt);
    setHud(this.game.registry, { hp: this.hp });
    bus.emit('heroHurt', dealt);

    this.game.effects.shake(120, 0.004);
    this.sprite.setTintFill(0xffffff);
    this.game.time.delayedCall(80, () => this.sprite.setTint(0xff6a6a));
    this.game.time.delayedCall(220, () => this.sprite.clearTint());
    this.game.tweens.add({ targets: this.sprite, alpha: 0.4, duration: 80, yoyo: true, repeat: 2 });
    if (this.hp <= 0) this.die();
  }

  /** Throw the hero out of a circle around (x, y): a shield bash, or the Pit Maw bursting out of the floor. */
  shove(x: number, y: number, radius: number): void {
    const dx = this.x - x;
    const dy = this.y - y;
    const d = Math.hypot(dx, dy);
    if (d >= radius) return;
    const a = d > 1 ? Math.atan2(dy, dx) : Math.PI / 2;
    this.locked = true;
    this.game.tweens.add({
      targets: this.sprite,
      x: Phaser.Math.Clamp(x + Math.cos(a) * radius, 12, ARENA.width - 12),
      y: Phaser.Math.Clamp(y + Math.sin(a) * radius, 30, ARENA.height - 4),
      duration: SHOVE_MS,
      ease: 'Quad.out',
      onComplete: () => (this.locked = false),
    });
  }

  /** Drop onto a new layer from above, then call `landed`. */
  dropIn(landed: () => void): void {
    this.sprite.setPosition(ARENA.width / 2, ARENA.height / 2 + FALL.startY).setVelocity(0, 0);
    this.locked = true;
    this.game.tweens.add({
      targets: this.sprite,
      y: ARENA.height / 2 + FALL.landY,
      duration: FALL.ms,
      ease: 'Quad.in',
      onComplete: () => {
        this.locked = false;
        this.game.effects.shake(150, 0.006);
        this.game.effects.burst('puff', this.x, this.y - 4);
        landed();
      },
    });
  }

  /** Stand still for the ending. */
  freeze(): void {
    this.sprite.anims.stop();
  }

  private die(): void {
    this.dead = true;
    setHud(this.game.registry, { dead: true });
    bus.emit('heroDied');
    this.game.physics.pause();
    this.sprite.anims.stop();
    this.sprite.setTint(0x6a4a6a);
    this.game.tweens.add({ targets: this.sprite, angle: this.sprite.flipX ? 90 : -90, y: this.y - 4, duration: 400, ease: 'Quad.out' });
  }
}
