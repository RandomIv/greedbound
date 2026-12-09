// Reading hero stats. Pure: no Phaser.
//
// getStat() is a stub that returns the hero's base value. Vlad's stat modifier system
// replaces it: items, shrines and contracts change these same stat names, and the game
// only ever reads stats through getStat().

import type { HeroDef, StatName } from '../types.ts';

/** The one way the game reads a hero stat. */
export function getStat(hero: HeroDef, name: StatName): number {
  return hero.stats[name];
}
