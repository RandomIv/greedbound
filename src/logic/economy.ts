// What one picked up coin is worth. Pure: no Phaser.

import { waveMods } from './contracts.ts';
import type { RunState } from './run.ts';

/** Coins added for one coin from the floor: contract multiplier, greed, leftovers carried over. */
export function coinValue(run: RunState, greed: number, r: number): number {
  run.coinCarry += waveMods.coins + (r < greed ? 1 : 0);
  const whole = Math.floor(run.coinCarry);
  run.coinCarry -= whole;
  run.earned += whole;
  return whole;
}
