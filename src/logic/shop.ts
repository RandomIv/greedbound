// Shop rules: rarity chances, offer rolls, prices, reroll and sell. Pure: no Phaser.
// rand is passed in so tests can use a seeded random.

import { ITEMS, SHOP } from '../data/index.ts';
import type { ItemDef, Rarity } from '../types.ts';
import type { Offer } from './run.ts';

export type Chances = Record<Rarity, number>;

const RARITIES: Rarity[] = ['common', 'uncommon', 'rare', 'legendary'];
// where the chance taken from common by luck goes
const LUCK_SPLIT = { uncommon: 0.6, rare: 0.3, legendary: 0.1 };

/** chances on this wave: a straight line from wave 1 to wave 14, then luck */
export function rarityChances(wave: number, luck = 0): Chances {
  const t = Math.min(1, Math.max(0, (wave - 1) / 13));
  const a = SHOP.rarity.wave1;
  const b = SHOP.rarity.wave14;
  const ch: Chances = {
    common: a.common + (b.common - a.common) * t,
    uncommon: a.uncommon + (b.uncommon - a.uncommon) * t,
    rare: a.rare + (b.rare - a.rare) * t,
    legendary: a.legendary + (b.legendary - a.legendary) * t,
  };
  if (luck > 0) {
    const moved = ch.common * Math.min(1, luck);
    ch.common -= moved;
    ch.uncommon += moved * LUCK_SPLIT.uncommon;
    ch.rare += moved * LUCK_SPLIT.rare;
    ch.legendary += moved * LUCK_SPLIT.legendary;
  }
  return ch;
}

export function rollRarity(ch: Chances, r: number): Rarity {
  let sum = 0;
  for (const k of RARITIES) {
    sum += ch[k];
    if (r < sum) return k;
  }
  return 'common';
}

export function offerPrice(item: ItemDef, wave: number, discount = 0): number {
  return Math.max(1, Math.round(item.price * (1 + SHOP.priceGrowth * (wave - 1)) * (1 - discount)));
}

export function pickItem(rarity: Rarity, r: number): ItemDef {
  let list = ITEMS.filter((i) => i.rarity === rarity);
  if (list.length === 0) list = ITEMS.filter((i) => i.rarity === 'common');
  return list[Math.floor(r * list.length) % list.length];
}

/**
 * New offers for the shop after `wave`. Offers in `keep` (locked ones) stay in their place.
 * With `rare` at least one offer is rare or better.
 */
export function rollOffers(
  wave: number,
  luck: number,
  count: number,
  keep: Array<Offer | null>,
  discount: number,
  rare: boolean,
  rand: () => number,
): Offer[] {
  const ch = rarityChances(wave, luck);
  const offers: Offer[] = [];
  let needRare = rare;
  for (let i = 0; i < count; i++) {
    const kept = keep[i];
    if (kept) {
      offers.push(kept);
      continue;
    }
    let rarity = rollRarity(ch, rand());
    if (needRare && rarity !== 'rare' && rarity !== 'legendary') rarity = 'rare';
    if (rarity === 'rare' || rarity === 'legendary') needRare = false;
    const item = pickItem(rarity, rand());
    offers.push({ key: item.key, price: offerPrice(item, wave, discount) });
  }
  return offers;
}

/**
 * Locked offers for the next shop. A locked offer stays in its place and gets the price
 * of the new wave (and its discount, if any). If its place is gone (a 5th offer after
 * Silence), it moves to the first free place, and if there is none, the shop gets one more.
 */
export function carryLocked(
  offers: Offer[],
  locked: boolean[],
  count: number,
  wave: number,
  discount: number,
): Array<Offer | null> {
  const keep: Array<Offer | null> = new Array(count).fill(null);
  const moved: Offer[] = [];
  offers.forEach((o, i) => {
    if (!locked[i] || !o || !o.key) return;
    const item = ITEMS.find((it) => it.key === o.key);
    if (!item) return;
    const fresh = { key: o.key, price: offerPrice(item, wave, discount) };
    if (i < count) keep[i] = fresh;
    else moved.push(fresh);
  });
  for (const o of moved) {
    const free = keep.indexOf(null);
    if (free >= 0) keep[free] = o;
    else keep.push(o);
  }
  return keep;
}

/** 2 coins + 1 per wave, and each reroll in the same shop costs 1 more */
export function rerollCost(wave: number, rerollsDone: number): number {
  return SHOP.reroll.base + SHOP.reroll.perWave * wave + SHOP.reroll.perReroll * rerollsDone;
}

/** a weapon sells for half its price on this wave */
export function sellPrice(item: ItemDef, wave: number): number {
  return Math.floor(offerPrice(item, wave) * SHOP.sellShare);
}

export function canBuy(money: number, offer: Offer, item: ItemDef, weaponCount: number): boolean {
  if (money < offer.price) return false;
  if (item.kind === 'weapon' && weaponCount >= SHOP.weaponSlots) return false;
  return true;
}
