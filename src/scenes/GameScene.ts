import Phaser from 'phaser';
import { ARENA, ZOOM } from '../config.ts';
import { RUN, heroDef } from '../data/index.ts';
import { resetHud } from '../core/hud.ts';
import type { HeroKey } from '../types.ts';
import { Effects } from '../systems/Effects.ts';
import { Arena } from '../systems/Arena.ts';
import { Player } from '../systems/Player.ts';
import { Enemies } from '../systems/Enemies.ts';
import type { Enemy } from '../systems/Enemies.ts';
import { Waves } from '../systems/Waves.ts';

// A run of the game. This scene only builds the systems, connects their collisions
// and updates them in order each frame; the game rules live in src/systems/.
// Systems reach each other through this scene (game.player, game.enemies, ...) and
// announce what happened on the event bus (src/core/events.ts) for the rest of the game.

export class GameScene extends Phaser.Scene {
  effects!: Effects;
  arena!: Arena;
  player!: Player;
  enemies!: Enemies;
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
    const hero = heroDef(this.heroKey);
    this.physics.world.setBounds(0, 0, ARENA.width, ARENA.height);

    this.effects = new Effects(this);
    this.arena = new Arena(this);
    this.player = new Player(this, hero);
    this.enemies = new Enemies(this);
    this.waves = new Waves(this);
    resetHud(this.registry, { heroName: hero.name, hp: this.player.hp, maxHp: this.player.hp, waveMax: RUN.waves });

    this.connectCollisions();
    this.setUpCamera();
    this.setUpKeys();
    this.waves.begin();
  }

  update(): void {
    if (this.player.dead) return;
    const time = this.time.now;
    this.player.update(time);
    this.enemies.update(time);
    this.waves.update(time);
  }

  /** True while the hero is alive and enemies are coming. */
  isPlaying(): boolean {
    return !this.player.dead && this.waves.fighting;
  }

  private connectCollisions(): void {
    const physics = this.physics.add;
    const hero = this.player.sprite;
    physics.overlap(hero, this.enemies.group, (_h, e) => this.enemies.touch(e as Enemy));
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
      if (this.player.dead) this.leave('game');
    });
    this.events.once('shutdown', () => kb.removeAllListeners());
  }

  private leave(to: string): void {
    this.scene.start(to, { hero: this.heroKey });
  }
}
