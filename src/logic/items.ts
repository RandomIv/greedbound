// Turning bought items into stat modifiers. Pure: no Phaser.

import { itemDef } from '../data/index.ts';
import { addModifier } from './modifiers.ts';

/** add the modifiers of one item. `n` makes the source unique when the same item is bought twice */
export function applyItem(key: string, n: number): void {
  const item = itemDef(key);
  if (!item || !item.mods) return;
  for (const m of item.mods) addModifier({ stat: m.stat, op: m.op, value: m.value, source: `item:${key}:${n}` });
}

/** how much max HP this item adds (the hero heals by that much when he buys it) */
export function itemMaxHp(key: string): number {
  const item = itemDef(key);
  let sum = 0;
  for (const m of item?.mods ?? []) if (m.stat === 'maxHp' && m.op === 'add') sum += m.value;
  return sum;
}
