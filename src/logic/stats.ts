// Reading hero stats. Pure: no Phaser.
//
// getStat() is a stub: the hero's base value plus the test bonus (U key).
// Vlad's stat modifier system replaces it: items, shrines and contracts change these
// same stat names, and the game only ever reads stats through getStat().

import type { HeroDef, StatName } from '../types.ts';

/** Test bonus from the U key, standing in for shop upgrades until the shop exists. */
const testBonus: Partial<Record<StatName, number>> = {};

export function addTestUpgrade(): void {
  testBonus.damage = (testBonus.damage ?? 0) + 0.25;
  testBonus.attackSpeed = (testBonus.attackSpeed ?? 0) + 0.15;
  testBonus.maxHp = (testBonus.maxHp ?? 0) + 5;
}

export function resetTestUpgrades(): void {
  for (const k of Object.keys(testBonus)) delete testBonus[k as StatName];
}

/** The one way the game reads a hero stat. */
export function getStat(hero: HeroDef, name: StatName): number {
  return hero.stats[name] + (testBonus[name] ?? 0);
}
