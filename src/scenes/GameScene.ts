import Phaser from 'phaser';
import { ARENA, ZOOM } from '../config.ts';
import { RUN, WEAPONS, heroDef } from '../data/index.ts';
import { announce, resetHud } from '../core/hud.ts';
import { addTestUpgrade, resetTestUpgrades } from '../logic/stats.ts';
import type { HeroKey } from '../types.ts';
import { Effects } from '../systems/Effects.ts';
import { Arena } from '../systems/Arena.ts';
import { Player } from '../systems/Player.ts';
import { Projectiles } from '../systems/Projectiles.ts';
import type { Shot } from '../systems/Projectiles.ts';
import { Weapons } from '../systems/Weapons.ts';
import { Enemies } from '../systems/Enemies.ts';
import type { Enemy } from '../systems/Enemies.ts';
import { Coins } from '../systems/Coins.ts';
import { Hazards } from '../systems/Hazards.ts';
import { Guardians } from '../systems/Guardians.ts';
import { Waves } from '../systems/Waves.ts';

// A run of the game. This scene only builds the systems, connects their collisions
// and updates them in order each frame; the game rules live in src/systems/.
// Systems reach each other through this scene (game.player, game.enemies, ...) and
// announce what happened on the event bus (src/core/events.ts) for the rest of the game.

export class GameScene extends Phaser.Scene {
  effects!: Effects;
  arena!: Arena;
  player!: Player;
  projectiles!: Projectiles;
  weapons!: Weapons;
  enemies!: Enemies;
  coins!: Coins;
  hazards!: Hazards;
  guardians!: Guardians;
  waves!: Waves;
  private heroKey: HeroKey = 'mercenary';

  constructor() {
    super('game');
  }

  /** Started from the hero select screen with { hero }. */
  init(data: { hero?: HeroKey }): void {
    this.heroKey = data.hero ?? this.heroKey;
  }

  create(): void {
    resetTestUpgrades();
    const hero = heroDef(this.heroKey);
    this.physics.world.setBounds(0, 0, ARENA.width, ARENA.height);

    this.effects = new Effects(this);
    this.arena = new Arena(this);
    this.player = new Player(this, hero);
    this.projectiles = new Projectiles(this);
    this.weapons = new Weapons(this, WEAPONS[hero.weapon]);
    this.enemies = new Enemies(this);
    this.coins = new Coins(this);
    this.hazards = new Hazards(this);
    this.guardians = new Guardians(this);
    this.waves = new Waves(this);
    resetHud(this.registry, { heroName: hero.name, hp: this.player.hp, maxHp: this.player.hp, waveMax: RUN.waves });

    this.connectCollisions();
    this.setUpCamera();
    this.setUpKeys();
    this.scene.launch('hud');
    this.waves.begin();
  }

  update(): void {
    if (this.player.dead || this.waves.phase === 'won') return;
    const time = this.time.now;
    this.player.update(time);
    this.enemies.update(time);
    this.weapons.update(time);
    this.hazards.update(time);
    this.waves.update(time);
    this.coins.update();
    this.projectiles.update(time);
  }

  /** True while the hero is alive and enemies are coming. */
  isPlaying(): boolean {
    return !this.player.dead && this.waves.fighting;
  }

  /** Damage everyone in a circle: the hero, and enemies (guardians only if `hitsGuardians`). */
  areaDamage(x: number, y: number, radius: number, heroDamage: number, enemyDamage: number, hitsGuardians: boolean): void {
    if (this.player.isNear(x, y, radius)) this.player.hurt(heroDamage);
    this.enemies.damageInRadius(x, y, radius, enemyDamage, hitsGuardians);
  }

  private connectCollisions(): void {
    const physics = this.physics.add;
    const hero = this.player.sprite;
    const barrels = this.hazards.barrels;
    physics.overlap(this.projectiles.heroShots, this.enemies.group, (s, e) => this.weapons.onHit(s as Shot, e as Enemy));
    physics.overlap(this.projectiles.heroShots, barrels.group, (s, b) => barrels.onShot(s as Shot, b as Phaser.GameObjects.Sprite));
    physics.overlap(hero, this.enemies.group, (_h, e) => this.enemies.touch(e as Enemy));
    physics.overlap(hero, this.projectiles.enemyShots, (_h, s) => this.onEnemyShot(s as Shot));
    physics.collider(hero, barrels.group);
    physics.collider(this.enemies.group, barrels.group);
  }

  private onEnemyShot(s: Shot): void {
    if (!s.active) return;
    this.projectiles.remove(s);
    this.player.hurt(s.damage);
  }

  private setUpCamera(): void {
    const cam = this.cameras.main;
    cam.setZoom(ZOOM).setBounds(0, 0, ARENA.width, ARENA.height).startFollow(this.player.sprite, true, 0.2, 0.2);
    cam.setRoundPixels(true);
  }

  private setUpKeys(): void {
    const kb = this.input.keyboard!;
    kb.on('keydown-ESC', () => this.leave('menu'));
    kb.on('keydown-R', () => {
      if (this.player.dead || this.waves.phase === 'won') this.leave('game');
    });
    // test shortcuts until the shop exists: N skips the wave (or kills the guardian), U is a fake upgrade
    kb.on('keydown-N', () => this.waves.skip());
    kb.on('keydown-U', () => this.testUpgrade());
    this.events.once('shutdown', () => kb.removeAllListeners());
  }

  private testUpgrade(): void {
    if (this.player.dead) return;
    addTestUpgrade();
    this.player.maxHpRaised(5);
    announce(this.registry, 'Test upgrade: +25% damage, +15% fire rate, +5 HP');
  }

  private leave(to: string): void {
    this.scene.stop('hud');
    this.scene.start(to, { hero: this.heroKey });
  }
}
