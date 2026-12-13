// A stand-in for GameScene with only what the Waves system touches, plus a fake clock.
// Lets the real src/systems/Waves.ts run in Node without Phaser or a browser.

import { vi } from 'vitest';
import type { GameScene } from '../../src/scenes/GameScene.ts';
import type { GuardianKind } from '../../src/types.ts';

export interface Spawn {
  at: number; // game time in ms when the red cross appeared
  elite: boolean;
}

export function fakeGame(guardian: GuardianKind = 'sentinel') {
  const registry = new Map<string, unknown>();
  const timers: Array<{ at: number; fn: () => void }> = [];
  const spawns: Spawn[] = [];

  const game = {
    /** GameScene's own clock; here the same fake clock as `time.now`. */
    get now(): number {
      return game.time.now;
    },
    time: {
      now: 0,
      delayedCall(ms: number, fn: () => void): void {
        timers.push({ at: game.time.now + ms, fn });
      },
    },
    registry: {
      set(key: string | Record<string, unknown>, value?: unknown): void {
        if (typeof key === 'string') registry.set(key, value);
        else for (const [k, v] of Object.entries(key)) registry.set(k, v);
      },
      inc(key: string, n: number): void {
        registry.set(key, ((registry.get(key) as number) ?? 0) + n);
      },
      get: (key: string): unknown => registry.get(key),
    },
    player: { dead: false },
    enemies: { count: 0, clear: vi.fn(), crumble: vi.fn() },
    projectiles: { clearAll: vi.fn(), clearEnemyShots: vi.fn() },
    coins: { collectAll: vi.fn() },
    hazards: { startWave: vi.fn(), clear: vi.fn(), enter: vi.fn() },
    guardians: { arrive: vi.fn(), skip: vi.fn() },
    arena: { spawnPoint: (): [number, number] => [100, 100], layer: { guardian, name: 'The Dirt' } },
    effects: {
      // the red cross before a spawn: size 7 marks an elite, 4 a normal enemy
      spawnMark: vi.fn((_x: number, _y: number, size: number) => {
        spawns.push({ at: game.now, elite: size > 6 });
      }),
    },
    intermission: vi.fn(),
  };

  /** Move the clock to `t`, firing timers that are due. */
  function advance(t: number): void {
    game.time.now = t;
    for (const timer of timers.filter((x) => x.at <= t)) {
      timers.splice(timers.indexOf(timer), 1);
      timer.fn();
    }
  }

  return { game, scene: game as unknown as GameScene, spawns, timers, registry, advance };
}
