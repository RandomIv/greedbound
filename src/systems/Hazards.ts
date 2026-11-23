import type { HazardKind } from '../types.ts';
import type { GameScene } from '../scenes/GameScene.ts';
import { Barrels } from './hazards/Barrels.ts';
import { SpikeTraps } from './hazards/SpikeTraps.ts';
import { LavaPools } from './hazards/LavaPools.ts';

/** What every layer hazard does. All hazards hurt enemies as well as the hero. */
export interface Hazard {
  /** The hero arrived on this hazard's layer. */
  enter(): void;
  /** A wave starts on this layer. */
  startWave(wave: number, time: number): void;
  /** Every frame while a fight is on. */
  update(time: number): void;
  /** The wave is over: take everything dangerous off the floor. */
  clear(): void;
  /** The hero falls to the next layer: remove everything. */
  leave(): void;
}

/** Runs the hazard of the current layer: barrels in the dirt, spike traps in the caves, lava in the volcano. */
export class Hazards {
  readonly barrels: Barrels;
  readonly spikes: SpikeTraps;
  readonly lava: LavaPools;
  private readonly game: GameScene;
  private readonly byKind: Record<HazardKind, Hazard>;
  private current: Hazard | null = null;

  constructor(game: GameScene) {
    this.game = game;
    this.barrels = new Barrels(game);
    this.spikes = new SpikeTraps(game);
    this.lava = new LavaPools(game);
    this.byKind = { barrels: this.barrels, spikes: this.spikes, lava: this.lava };
  }

  enter(kind: HazardKind): void {
    this.current?.leave();
    this.current = this.byKind[kind];
    this.current.enter();
  }

  startWave(wave: number, time: number): void {
    this.current?.startWave(wave, time);
  }

  update(time: number): void {
    if (this.game.waves.fighting) this.current?.update(time);
  }

  clear(): void {
    this.current?.clear();
  }
}
