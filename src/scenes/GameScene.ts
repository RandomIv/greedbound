import Phaser from 'phaser';
import { ARENA, ZOOM } from '../config.ts';
import { RUN, heroDef } from '../data/index.ts';
import { getHud, resetHud, setHud } from '../core/hud.ts';
import { bus } from '../core/events.ts';
import { clearModifiers, tickModifiers } from '../logic/modifiers.ts';
import { applyItem } from '../logic/items.ts';
import { finishContract, noContract } from '../logic/contracts.ts';
import { newRun, run, setRun } from '../logic/run.ts';
import { clearRun, loadRun, saveRun } from '../logic/save.ts';
import type { RunSave } from '../logic/save.ts';
import { isGuardianWave } from '../logic/scaling.ts';
import type { HeroKey } from '../types.ts';
import { toggleMute } from '../core/sound.ts';
import { sfx } from '../core/audio.ts';
import { Effects } from '../systems/Effects.ts';
import { Arena } from '../systems/Arena.ts';
import { Player } from '../systems/Player.ts';
import { Projectiles } from '../systems/Projectiles.ts';
import type { Shot } from '../systems/Projectiles.ts';
import { Arsenal } from '../systems/Arsenal.ts';
import { Enemies } from '../systems/Enemies.ts';
import type { Enemy } from '../systems/Enemies.ts';
import { Coins } from '../systems/Coins.ts';
import { Hazards } from '../systems/Hazards.ts';
import { Guardians } from '../systems/Guardians.ts';
import { Waves } from '../systems/Waves.ts';
import { Shrines } from '../systems/Shrines.ts';
import { Chests } from '../systems/Chests.ts';
import { Lighting } from '../systems/Lighting.ts';
import { GameSounds } from '../systems/GameSounds.ts';

// A run of the game. This scene only builds the systems, connects their collisions
// and updates them in order each frame; the game rules live in src/systems/.
// Systems reach each other through this scene (game.player, game.enemies, ...) and
// announce what happened on the event bus (src/core/events.ts) for the rest of the game.

export class GameScene extends Phaser.Scene {
  effects!: Effects;
  arena!: Arena;
  player!: Player;
  projectiles!: Projectiles;
  weapons!: Arsenal;
  enemies!: Enemies;
  coins!: Coins;
  hazards!: Hazards;
  guardians!: Guardians;
  waves!: Waves;
  shrines!: Shrines;
  chests!: Chests;
  lighting!: Lighting;
  sounds!: GameSounds;
  private heroKey: HeroKey = 'mercenary';
  private resume: RunSave | null = null;
  private offs: Array<() => void> = [];
  private ended = false;
  /**
   * Game time in ms: it only moves while this scene runs. Phaser's `time.now` is the loop's
   * clock and keeps going while the scene is paused (shop, pause screen), so every deadline
   * built on it (wave timer, cooldowns) jumped ahead by the time spent there.
   */
  now = 0;

  constructor() {
    super('game');
  }

  /** Started from the hero select screen with { hero }, or from the menu with { resume: true }. */
  init(data: { hero?: HeroKey; resume?: boolean }): void {
    this.heroKey = data.hero ?? this.heroKey;
    this.resume = data.resume ? loadRun() : null;
    if (this.resume) this.heroKey = this.resume.run.hero;
  }

  create(): void {
    this.ended = false;
    this.now = 0;
    const hero = heroDef(this.heroKey);
    // the build first: the hero reads max HP from it when he is made
    clearModifiers();
    if (this.resume) {
      setRun(this.resume.run);
      run.items.forEach((key, n) => applyItem(key, n));
    } else {
      setRun(newRun(hero.key, hero.weapon));
    }
    noContract(run);
    this.physics.world.setBounds(0, 0, ARENA.width, ARENA.height);

    this.effects = new Effects(this);
    this.arena = new Arena(this);
    this.player = new Player(this, hero);
    this.projectiles = new Projectiles(this);
    this.weapons = new Arsenal(this, run.weapons);
    this.enemies = new Enemies(this);
    this.coins = new Coins(this);
    this.hazards = new Hazards(this);
    this.guardians = new Guardians(this);
    this.waves = new Waves(this);
    this.shrines = new Shrines(this);
    this.chests = new Chests(this);
    this.lighting = new Lighting(this);
    this.sounds = new GameSounds(this);
    resetHud(this.registry, { heroName: hero.name, hp: this.player.hp, maxHp: this.player.hp, waveMax: RUN.waves });

    this.connectCollisions();
    this.setUpCamera();
    this.setUpKeys();
    this.listen();
    this.scene.launch('hud');
    if (this.resume) {
      this.player.hp = Math.min(this.resume.hp, this.player.hp);
      setHud(this.registry, { hp: this.player.hp, coins: this.resume.money, kills: this.resume.kills });
      this.waves.resume(this.resume.nextWave, this.resume.layer);
    } else {
      clearRun();
      this.waves.begin();
    }
  }

  /** Between waves: save, then the shop (and the contract screen) on top of the paused game. */
  intermission(next: number): void {
    if (this.player.dead || this.ended) return;
    if (next > RUN.waves) return;
    saveRun({
      run,
      nextWave: next,
      layer: this.arena.index,
      money: getHud(this.registry, 'coins'),
      kills: getHud(this.registry, 'kills'),
      hp: this.player.hp,
    });
    this.player.sprite.setVelocity(0, 0);
    this.scene.pause();
    this.scene.launch('shop', { wave: next });
  }

  /** The shop or the contract screen is done: fight. */
  startNextWave(next: number): void {
    this.scene.resume();
    this.waves.startWave(next);
  }

  /** Does the wave before `next` get a contract offer (from wave 2, not on guardian waves). */
  hasContract(next: number): boolean {
    return next >= 2 && !isGuardianWave(next);
  }

  /** Max HP changed in the shop: heal by the difference, never below 1 HP. */
  buildChanged(maxHpDelta: number): void {
    const maxHp = this.player.stat('maxHp');
    this.player.hp = Math.max(1, Math.min(maxHp, this.player.hp + maxHpDelta));
    setHud(this.registry, { hp: this.player.hp, maxHp });
  }

  private listen(): void {
    this.offs = [
      bus.on('waveEnded', () => {
        finishContract(run);
        setHud(this.registry, { contract: '' });
      }),
      bus.on('heroDied', () => this.time.delayedCall(1800, () => this.end(false))),
      bus.on('runWon', () => this.end(true)),
    ];
    this.events.once('shutdown', () => {
      for (const off of this.offs) off();
      this.offs = [];
    });
  }

  /** The run is over: to the outro (won) or straight to the results. */
  private end(won: boolean): void {
    if (this.ended) return;
    this.ended = true;
    clearRun();
    const results = {
      won,
      hero: this.heroKey,
      wave: this.waves.wave,
      layer: this.arena.layer.name,
      layerIndex: this.arena.index,
      kills: getHud(this.registry, 'kills'),
      earned: run.earned,
      contracts: run.contractsDone,
    };
    this.scene.stop('hud');
    if (won) this.scene.start('story', { part: 'outro', hero: this.heroKey, next: 'results', nextData: results });
    else this.scene.start('results', results);
  }

  update(_loopTime: number, delta: number): void {
    // the same delta the timers of `this.time` use, so delayed calls and deadlines agree
    this.now += delta * this.time.timeScale;
    if (this.player.dead || this.waves.phase === 'won') return;
    const time = this.now;
    tickModifiers(time);
    this.player.update(time);
    this.enemies.update(time);
    this.weapons.update(time);
    this.hazards.update(time);
    this.waves.update(time);
    this.shrines.update(time);
    this.chests.update();
    this.lighting.update(time);
    this.sounds.update();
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
    kb.on('keydown-ESC', () => this.pause());
    kb.on('keydown-P', () => this.pause());
    kb.on('keydown-M', () => toggleMute(this));
    // test shortcut, only in `npm run dev`: N skips the wave (or kills the guardian)
    if (import.meta.env.DEV) kb.on('keydown-N', () => this.waves.skip());
    this.events.once('shutdown', () => kb.removeAllListeners());
  }

  private pause(): void {
    if (this.player.dead || this.ended || this.waves.phase === 'won') return;
    sfx(this, 'pause');
    this.scene.pause();
    this.scene.launch('pause');
  }

  /** Back to the menu from the pause screen. The run stays saved from the last shop. */
  quit(): void {
    this.scene.stop('hud');
    this.scene.start('menu');
  }
}
