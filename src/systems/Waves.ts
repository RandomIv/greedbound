import { RUN } from '../data/index.ts';
import { bus } from '../core/events.ts';
import { announce, setHud } from '../core/hud.ts';
import { eliteChance, spawnInterval, waveLength } from '../logic/scaling.ts';
import { pickEnemy } from '../logic/spawning.ts';
import type { GameScene } from '../scenes/GameScene.ts';

/** fight: a regular wave on a timer. pause: between waves. */
export type RunPhase = 'fight' | 'pause';

const MS = {
  firstWave: 1200, // after the layer name, before wave 1 and after landing on a new layer
  betweenWaves: 2200,
  firstSpawn: 600,
};

/** The run: waves on a timer, one after another. */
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

  /** True while enemies are coming. */
  get fighting(): boolean {
    return this.phase === 'fight';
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
    }
  }

  private enterLayer(index: number): void {
    this.game.arena.build(index);
    this.game.hazards.enter(this.game.arena.layer.hazard);
  }

  private startWave(n: number): void {
    const game = this.game;
    if (game.player.dead) return;
    const now = game.time.now;
    this.wave = n;
    setHud(game.registry, { wave: n });
    bus.emit('waveStarted', n);
    game.hazards.startWave(n, now);

    this.phase = 'fight';
    this.endsAt = now + waveLength(n) * 1000;
    this.spawnEvery = spawnInterval(n);
    this.nextSpawn = now + MS.firstSpawn;
    announce(game.registry, `Wave ${n}`);
  }

  private endWave(): void {
    this.phase = 'pause';
    this.clearField();
    bus.emit('waveEnded', this.wave);
    announce(this.game.registry, `Wave ${this.wave} cleared`);
    this.game.time.delayedCall(MS.betweenWaves, () => this.startWave(this.wave + 1));
  }

  /** Remove enemies, shots and hazards; the coins on the floor go to the hero. */
  private clearField(): void {
    const game = this.game;
    game.enemies.clear();
    game.projectiles.clearAll();
    game.coins.collectAll();
    game.hazards.clear();
  }

  /** One enemy every `spawnEvery` ms, at a red cross away from the hero. */
  private spawn(time: number): void {
    const enemies = this.game.enemies;
    if (time < this.nextSpawn || enemies.count >= RUN.maxEnemies) return;
    this.nextSpawn = time + this.spawnEvery;

    const [x, y] = this.game.arena.spawnPoint();
    const kind = pickEnemy(this.wave, Math.random());
    const elite = Math.random() < eliteChance(this.wave);
    this.game.effects.spawnMark(x, y, elite ? 7 : 4, () => enemies.spawn(kind, x, y, elite));
  }
}
