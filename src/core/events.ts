import Phaser from 'phaser';
import type { EnemyKind, GuardianKind } from '../types.ts';

// The event bus: systems announce what happened instead of calling each other.
// Other parts of the game (shop, items, contracts, chests, HUD) subscribe here.
//
//   const off = bus.on('eliteKilled', (x, y) => dropChest(x, y));
//   ...
//   off(); // unsubscribe, e.g. when a scene shuts down

export interface GameEvents {
  runStarted: [];
  waveStarted: [wave: number];
  waveEnded: [wave: number];
  enemyKilled: [kind: EnemyKind, elite: boolean, x: number, y: number];
  eliteKilled: [x: number, y: number];
  guardianDown: [kind: GuardianKind];
  heroHurt: [damage: number];
  heroDied: [];
  runWon: [];
}

export type EventName = keyof GameEvents;

export class EventBus {
  private readonly emitter = new Phaser.Events.EventEmitter();

  /** Subscribe; returns a function that unsubscribes. */
  on<K extends EventName>(event: K, handler: (...args: GameEvents[K]) => void): () => void {
    const fn = handler as (...args: unknown[]) => void;
    this.emitter.on(event, fn);
    return () => this.emitter.off(event, fn);
  }

  emit<K extends EventName>(event: K, ...args: GameEvents[K]): void {
    this.emitter.emit(event, ...args);
  }
}

/** One bus for the whole game. */
export const bus = new EventBus();
