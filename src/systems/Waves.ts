import { bus } from '../core/events.ts';
import { announce } from '../core/hud.ts';
import type { GameScene } from '../scenes/GameScene.ts';

/** fight: a regular wave on a timer. pause: between waves. */
export type RunPhase = 'fight' | 'pause';

/** The run: the layer the hero stands on and, later, the waves. */
export class Waves {
  phase: RunPhase = 'pause';
  wave = 0;
  private readonly game: GameScene;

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
  }

  private enterLayer(index: number): void {
    this.game.arena.build(index);
  }
}
