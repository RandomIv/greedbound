// What one picked up coin is worth. Pure: no Phaser.

import { waveMods } from './contracts.ts';
import type { RunState } from './run.ts';

/**
 * Coins added for one coin from the floor: contract multiplier, greed, leftovers carried over.
 * Greed makes the coin count twice, so under Bloodlust (x2) a greedy coin is 4, not 3.
 */
export function coinValue(run: RunState, greed: number, r: number): number {
  run.coinCarry += waveMods.coins * (r < greed ? 2 : 1);
  // 1.3 + 1.3 + ... is never exact in floats: 10 coins could give 12.999 and pay 12
  const whole = Math.floor(run.coinCarry + 1e-9);
  run.coinCarry = Math.max(0, run.coinCarry - whole);
  run.earned += whole;
  return whole;
}
