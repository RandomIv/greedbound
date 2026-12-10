import { RUN, STORY } from '../data/index.ts';
import { bus } from '../core/events.ts';
import { announce, setHud } from '../core/hud.ts';
import { eliteChance, isGuardianWave, spawnInterval, waveLength } from '../logic/scaling.ts';
import { pickEnemy } from '../logic/spawning.ts';
import { waveMods } from '../logic/contracts.ts';
import { sfx } from '../core/audio.ts';
import type { GuardianKind } from '../types.ts';
import type { GameScene } from '../scenes/GameScene.ts';

/** fight: a regular wave on a timer. guardian: a guardian fight. pause: between waves. won: the seal is broken. */
export type RunPhase = 'fight' | 'guardian' | 'pause' | 'won';

const MS = {
  firstWave: 1200, // after the layer name, before wave 1 and after landing on a new layer
  betweenWaves: 2200,
  firstSpawn: 600,
  crumble: 600, // after a guardian falls, the rest of the field dies
  sealNews: 2600, // after the guardian's last words
  fall: 4400,
  floorBreaks: 900,
  fade: 400,
  winScreen: 4200,
};

/**
 * The run from start to end: 15 waves over three layers. Regular waves run on a timer;
 * waves 5, 10 and 15 are guardian fights. A dead guardian breaks the floor and the hero
 * falls to the next layer; the last one breaks the seal.
 */
export class Waves {
  phase: RunPhase = 'pause';
  wave = 0;
  private readonly game: GameScene;
  private endsAt = 0;
  private nextSpawn = 0;
  private spawnEvery = 1000;

  constructor(game: GameScene) {
    this.game = game;
  }

  /** True while enemies are coming (a regular wave or a guardian fight). */
  get fighting(): boolean {
    return this.phase === 'fight' || this.phase === 'guardian';
  }

  /** Loaded from a save: go straight to the shop before wave `next` on layer `layer`. */
  resume(next: number, layer: number): void {
    bus.emit('runStarted');
    for (let i = 0; i < layer; i++) this.game.arena.crackSeal();
    this.enterLayer(layer);
    this.wave = next - 1;
    setHud(this.game.registry, { wave: this.wave });
    this.game.time.delayedCall(300, () => this.game.intermission(next));
  }

  begin(): void {
    bus.emit('runStarted');
    this.enterLayer(0);
    announce(this.game.registry, this.game.arena.layer.name);
    this.game.time.delayedCall(MS.firstWave, () => this.startWave(1));
  }

  update(time: number): void {
    if (this.phase === 'fight') {
      setHud(this.game.registry, { timeLeft: Math.max(0, Math.ceil((this.endsAt - time) / 1000)) });
      if (time >= this.endsAt) this.endWave();
      else this.spawn(time);
    } else if (this.phase === 'guardian') {
      this.spawn(time);
    }
  }

  /** Test shortcut: end the regular wave now, or kill the guardian. */
  skip(): void {
    if (this.game.player.dead) return;
    if (this.phase === 'fight') this.endsAt = 0;
    else if (this.phase === 'guardian') this.game.guardians.skip();
  }

  /** The guardian of this layer is dead. */
  guardianDefeated(kind: GuardianKind): void {
    const game = this.game;
    game.arena.crackSeal();
    game.time.delayedCall(MS.crumble, () => {
      game.enemies.crumble();
      game.projectiles.clearEnemyShots();
    });
    // the guardian's last words: the only true voice in the Pit
    announce(game.registry, STORY.lastWords[kind]);
    if (game.arena.isLastLayer) {
      this.win();
    } else {
      this.phase = 'pause';
      game.time.delayedCall(MS.sealNews, () => announce(game.registry, 'The seal weakens.'));
      game.time.delayedCall(MS.fall, () => this.fall());
    }
  }

  private enterLayer(index: number): void {
    this.game.arena.build(index);
    this.game.hazards.enter(this.game.arena.layer.hazard);
  }

  startWave(n: number): void {
    const game = this.game;
    if (game.player.dead) return;
    const now = game.time.now;
    this.wave = n;
    setHud(game.registry, { wave: n });
    bus.emit('waveStarted', n);
    game.hazards.startWave(n, now);

    if (isGuardianWave(n)) {
      this.phase = 'guardian';
      setHud(game.registry, { timeLeft: 0 });
      announce(game.registry, `Wave ${n}: the guardian awakens`);
      game.guardians.arrive(game.arena.layer.guardian);
      this.spawnEvery = RUN.guardianWave.spawnEveryMs;
      this.nextSpawn = now + RUN.guardianWave.firstSpawnMs;
    } else {
      this.phase = 'fight';
      // contracts: Overtime makes it longer, Horde sends more
      this.endsAt = now + (waveLength(n) + waveMods.seconds) * 1000;
      this.spawnEvery = spawnInterval(n) / waveMods.enemies;
      for (let i = 0; i < waveMods.elites; i++) {
        game.time.delayedCall(4000 + i * 6000, () => this.spawnElite());
      }
      this.nextSpawn = now + MS.firstSpawn;
      announce(game.registry, `Wave ${n}`);
    }
  }

  private endWave(): void {
    this.phase = 'pause';
    this.clearField();
    bus.emit('waveEnded', this.wave);
    announce(this.game.registry, `Wave ${this.wave} cleared`);
    this.game.time.delayedCall(MS.betweenWaves, () => this.game.intermission(this.wave + 1));
  }

  /** Remove enemies, shots and hazards; the coins on the floor go to the hero. */
  private clearField(): void {
    const game = this.game;
    game.enemies.clear();
    game.projectiles.clearAll();
    game.coins.collectAll();
    game.hazards.clear();
  }

  /** One enemy every `spawnEvery` ms, at a red cross away from the hero. Guardian waves send only a few helpers. */
  private spawn(time: number): void {
    const enemies = this.game.enemies;
    if (time < this.nextSpawn || enemies.count >= RUN.maxEnemies) return;
    const guardianWave = this.phase === 'guardian';
    if (guardianWave && enemies.count >= RUN.guardianWave.maxEnemies) return;
    // the last seconds of a regular wave are quiet, so the field can thin out before the timer ends
    if (!guardianWave && time >= this.endsAt - RUN.quietEndSeconds * 1000) return;
    this.nextSpawn = time + this.spawnEvery;

    const [x, y] = this.game.arena.spawnPoint();
    const kind = pickEnemy(this.wave, Math.random());
    const elite = !guardianWave && Math.random() < eliteChance(this.wave);
    this.game.effects.spawnMark(x, y, elite ? 7 : 4, () => enemies.spawn(kind, x, y, elite));
  }

  /** Elite Hunt contract: an extra elite at a red cross. */
  private spawnElite(): void {
    if (this.phase !== 'fight') return;
    const [x, y] = this.game.arena.spawnPoint();
    const kind = pickEnemy(Math.max(this.wave, 3), Math.random());
    this.game.effects.spawnMark(x, y, 7, () => this.game.enemies.spawn(kind, x, y, true));
  }

  /** The floor gives way: fade out, build the next layer, the hero drops in. */
  private fall(): void {
    const game = this.game;
    const cam = game.cameras.main;
    this.phase = 'pause';
    game.effects.shake(600, 0.01);
    sfx(game, 'fall');
    announce(game.registry, 'The floor gives way...');
    game.time.delayedCall(MS.floorBreaks, () => {
      cam.fadeOut(MS.fade, 0, 0, 0);
      cam.once('camerafadeoutcomplete', () => {
        this.clearField();
        this.enterLayer(game.arena.index + 1);
        cam.fadeIn(MS.fade, 0, 0, 0);
        game.player.dropIn(() => {
          announce(game.registry, game.arena.layer.name);
          game.time.delayedCall(MS.firstWave, () => game.intermission(this.wave + 1));
        });
      });
    });
  }

  /** The last guardian is dead: the seal breaks. */
  private win(): void {
    const game = this.game;
    this.phase = 'won';
    game.physics.pause();
    game.player.freeze();
    game.time.delayedCall(MS.sealNews, () => {
      game.effects.shake(1500, 0.015);
      game.cameras.main.flash(800, 255, 179, 71);
      announce(game.registry, 'The seal is broken.');
    });
    game.time.delayedCall(MS.winScreen, () => {
      setHud(game.registry, { won: true });
      bus.emit('runWon');
    });
  }
}
