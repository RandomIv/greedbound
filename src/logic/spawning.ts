// Which regular enemy spawns next. Pure: the random roll is passed in.

import { ENEMIES } from '../data/index.ts';
import type { RegularKind } from '../types.ts';

const REGULAR: RegularKind[] = ['crawler', 'bat', 'spitter', 'brute', 'splitter'];

/** Regular enemies that can appear on wave n. */
export function unlockedEnemies(wave: number): RegularKind[] {
  return REGULAR.filter((k) => (ENEMIES[k].firstWave ?? Infinity) <= wave);
}

/** Pick one item by weight; `roll` is a number in 0..1. */
export function pickWeighted<T>(items: T[], weight: (item: T) => number, roll: number): T {
  let left = roll * items.reduce((sum, item) => sum + weight(item), 0);
  for (const item of items) {
    left -= weight(item);
    if (left <= 0) return item;
  }
  return items[0];
}

/** The enemy to spawn on wave n for a random roll in 0..1. */
export function pickEnemy(wave: number, roll: number): RegularKind {
  return pickWeighted(unlockedEnemies(wave), (k) => ENEMIES[k].weight ?? 0, roll);
}
