// Reading hero stats. Pure: no Phaser.
//
// The game only ever reads stats through getStat(). The value is the hero's base
// stat with all the modifiers on top (items, shrines, contracts), see modifiers.ts.

import type { HeroDef, StatName } from '../types.ts';
import { addModifier, applyModifiers, removeSource } from './modifiers.ts';

/** Test bonus from the U key, until the shop is there. */
export function addTestUpgrade(): void {
  addModifier({ stat: 'damage', op: 'add', value: 0.25, source: 'test' });
  addModifier({ stat: 'attackSpeed', op: 'add', value: 0.15, source: 'test' });
  addModifier({ stat: 'maxHp', op: 'add', value: 5, source: 'test' });
}

export function resetTestUpgrades(): void {
  removeSource('test');
}

/** The one way the game reads a hero stat. */
export function getStat(hero: HeroDef, name: StatName): number {
  let v = applyModifiers(hero.stats[name], name);
  // some stats make no sense below zero
  if (name === 'maxHp') v = Math.max(1, Math.round(v));
  else if (name !== 'damageTaken') v = Math.max(0, v);
  return v;
}
