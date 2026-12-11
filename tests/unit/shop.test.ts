import { describe, expect, it } from 'vitest';
import { canBuy, carryLocked, offerPrice, pickItem, rarityChances, rerollCost, rollOffers, rollRarity, sellPrice } from '../../src/logic/shop.ts';
import type { Chances } from '../../src/logic/shop.ts';
import { ITEMS, SHOP, itemDef } from '../../src/data/index.ts';
import type { ItemDef, Rarity } from '../../src/types.ts';
import type { Offer } from '../../src/logic/run.ts';
import { RARITIES } from '../helpers/names.ts';
import { ALMOST_ONE, seeded } from '../helpers/rng.ts';

const item = (key: string): ItemDef => itemDef(key)!;
const sum = (ch: Chances): number => RARITIES.reduce((s, r) => s + ch[r], 0);

describe('rarity chances', () => {
  it('match the GDD table on wave 1 (85 / 15 / 0 / 0)', () => {
    const ch = rarityChances(1);
    expect(ch.common).toBeCloseTo(0.85, 10);
    expect(ch.uncommon).toBeCloseTo(0.15, 10);
    expect(ch.rare).toBe(0);
    expect(ch.legendary).toBe(0);
  });

  it('match the GDD table on wave 14 (40 / 35 / 20 / 5)', () => {
    const ch = rarityChances(14);
    expect(ch.common).toBeCloseTo(0.4, 10);
    expect(ch.uncommon).toBeCloseTo(0.35, 10);
    expect(ch.rare).toBeCloseTo(0.2, 10);
    expect(ch.legendary).toBeCloseTo(0.05, 10);
  });

  it('change in a straight line between wave 1 and wave 14', () => {
    for (const r of RARITIES) {
      const step = rarityChances(2)[r] - rarityChances(1)[r];
      for (let w = 2; w <= 14; w++) {
        expect(rarityChances(w)[r] - rarityChances(w - 1)[r]).toBeCloseTo(step, 10);
      }
    }
  });

  it('stay at the wave 1 and wave 14 values outside that range', () => {
    expect(rarityChances(0)).toEqual(rarityChances(1));
    expect(rarityChances(20)).toEqual(rarityChances(14));
  });

  it('always add up to 100%', () => {
    for (let w = 1; w <= 15; w++) expect(sum(rarityChances(w))).toBeCloseTo(1, 10);
  });

  it('luck moves chance from Common to the higher rarities', () => {
    const plain = rarityChances(1);
    const lucky = rarityChances(1, 0.2);
    expect(lucky.common).toBeCloseTo(plain.common * 0.8, 10);
    expect(lucky.uncommon).toBeGreaterThan(plain.uncommon);
    expect(lucky.rare).toBeGreaterThan(plain.rare);
    expect(lucky.legendary).toBeGreaterThan(plain.legendary);
    expect(sum(lucky)).toBeCloseTo(1, 10);
  });

  it('luck of 1 or more takes all of Common, never more', () => {
    expect(rarityChances(7, 1).common).toBe(0);
    expect(rarityChances(7, 5)).toEqual(rarityChances(7, 1));
  });
});

describe('rarity rolls', () => {
  it('pick the rarity whose band the roll falls in', () => {
    const ch = rarityChances(1);
    expect(rollRarity(ch, 0)).toBe('common');
    expect(rollRarity(ch, 0.8499)).toBe('common');
    expect(rollRarity(ch, 0.85)).toBe('uncommon');
    expect(rollRarity(ch, ALMOST_ONE)).toBe('uncommon');
    const late = rarityChances(14);
    expect(rollRarity(late, 0.96)).toBe('legendary');
  });

  it.each([1, 7, 14])('follow the chances of wave %i over 20 000 seeded rolls', (wave) => {
    const rand = seeded(wave * 7919);
    const ch = rarityChances(wave);
    const counts: Record<Rarity, number> = { common: 0, uncommon: 0, rare: 0, legendary: 0 };
    const N = 20_000;
    for (let i = 0; i < N; i++) counts[rollRarity(ch, rand())] += 1;
    for (const r of RARITIES) expect(Math.abs(counts[r] / N - ch[r])).toBeLessThan(0.015);
  });
});

describe('prices', () => {
  it('are the base price on wave 1', () => {
    for (const i of ITEMS) expect(offerPrice(i, 1)).toBe(i.price);
  });

  it('grow by 10% of the base price per wave: base x (1 + 0.1 x (wave - 1))', () => {
    expect(offerPrice(item('w-pistol'), 2)).toBe(17); // 16.5 rounds up
    expect(offerPrice(item('w-pistol'), 11)).toBe(30);
    expect(offerPrice(item('twin-fang'), 14)).toBe(Math.round(80 * 2.3));
  });

  it('rise with the wave for every offer', () => {
    for (const i of ITEMS) {
      for (let w = 2; w <= 14; w++) expect(offerPrice(i, w)).toBeGreaterThanOrEqual(offerPrice(i, w - 1));
      expect(offerPrice(i, 14)).toBeGreaterThan(offerPrice(i, 1));
    }
  });

  it('take a discount off (Iron Will: next shop 25% cheaper)', () => {
    expect(offerPrice(item('bandage'), 1, 0.25)).toBe(8); // 7.5 rounds up
    expect(offerPrice(item('dragon-heart'), 5, 0.25)).toBe(Math.round(85 * 1.4 * 0.75));
  });

  it('never drop below 1 coin', () => {
    expect(offerPrice(item('bandage'), 1, 1)).toBe(1);
    expect(offerPrice(item('bandage'), 1, 0.99)).toBe(1);
  });
});

describe('reroll cost', () => {
  it('is 2 coins + 1 per wave', () => {
    expect(rerollCost(1, 0)).toBe(3);
    expect(rerollCost(5, 0)).toBe(7);
    expect(rerollCost(14, 0)).toBe(16);
  });

  it('rises by 1 with each reroll in the same shop', () => {
    expect([0, 1, 2, 3].map((n) => rerollCost(4, n))).toEqual([6, 7, 8, 9]);
  });

  it('starts from the base again in the next shop (the reroll counter is back to 0)', () => {
    const afterThreeRerolls = rerollCost(4, 3);
    const nextShop = rerollCost(5, 0);
    expect(nextShop).toBe(SHOP.reroll.base + SHOP.reroll.perWave * 5);
    expect(nextShop).toBeLessThan(afterThreeRerolls);
  });
});

describe('selling a weapon', () => {
  it('returns 50% of its current price, rounded down', () => {
    expect(sellPrice(item('w-pistol'), 1)).toBe(7); // 15 / 2
    expect(sellPrice(item('w-shotgun'), 1)).toBe(15);
    expect(sellPrice(item('w-rifle'), 5)).toBe(24); // 35 * 1.4 = 49 -> 24
  });

  it('is never more than the buy price', () => {
    for (const i of ITEMS) for (let w = 1; w <= 14; w++) expect(sellPrice(i, w)).toBeLessThanOrEqual(offerPrice(i, w));
  });
});

describe('buying', () => {
  const offer = (key: string, wave = 1): Offer => ({ key, price: offerPrice(item(key), wave) });

  it('fails without enough coins', () => {
    expect(canBuy(9, offer('bandage'), item('bandage'), 1)).toBe(false);
    expect(canBuy(0, offer('w-pistol'), item('w-pistol'), 1)).toBe(false);
  });

  it('works with exactly enough coins', () => {
    expect(canBuy(10, offer('bandage'), item('bandage'), 1)).toBe(true);
  });

  it('refuses a 4th weapon (3 slots)', () => {
    expect(SHOP.weaponSlots).toBe(3);
    expect(canBuy(999, offer('w-rifle'), item('w-rifle'), 2)).toBe(true);
    expect(canBuy(999, offer('w-rifle'), item('w-rifle'), 3)).toBe(false);
  });

  it('allows items when all weapon slots are full', () => {
    expect(canBuy(999, offer('drill'), item('drill'), 3)).toBe(true);
  });
});

describe('picking an item of a rarity', () => {
  it.each(RARITIES)('returns only %s offers, and every one of them can come up', (rarity) => {
    const pool = ITEMS.filter((i) => i.rarity === rarity);
    const seen = new Set<string>();
    for (let k = 0; k < pool.length; k++) {
      const r = (k + 0.5) / pool.length;
      const picked = pickItem(rarity, r);
      expect(picked.rarity).toBe(rarity);
      seen.add(picked.key);
    }
    expect(seen.size).toBe(pool.length);
    expect(pickItem(rarity, ALMOST_ONE).rarity).toBe(rarity);
  });
});

describe('rolling shop offers', () => {
  it('rolls 4 offers with prices for the wave', () => {
    const offers = rollOffers(3, 0, SHOP.offers, [], 0, false, seeded(1));
    expect(offers).toHaveLength(4);
    for (const o of offers) expect(o.price).toBe(offerPrice(item(o.key), 3));
  });

  it('rolls 5 offers after Silence', () => {
    expect(rollOffers(3, 0, 5, [], 0, false, seeded(2))).toHaveLength(5);
  });

  it('applies the Iron Will discount to new offers', () => {
    for (const o of rollOffers(6, 0, 4, [], 0.25, false, seeded(3))) {
      expect(o.price).toBe(offerPrice(item(o.key), 6, 0.25));
    }
  });

  it('only offers common and uncommon things on wave 1', () => {
    const rand = seeded(4);
    for (let k = 0; k < 200; k++) {
      for (const o of rollOffers(1, 0, 4, [], 0, false, rand)) {
        expect(['common', 'uncommon']).toContain(item(o.key).rarity);
      }
    }
  });

  it('keeps a guaranteed Rare (Overtime reward) even on wave 1, where Rare has a 0% chance', () => {
    const rand = seeded(5);
    for (let k = 0; k < 100; k++) {
      const offers = rollOffers(1, 0, 4, [], 0, true, rand);
      expect(offers.some((o) => ['rare', 'legendary'].includes(item(o.key).rarity))).toBe(true);
    }
  });

  it('locked offers carry over to the next shop in the same place', () => {
    const first = rollOffers(2, 0, 4, [], 0, false, seeded(6));
    const keep = [null, first[1], null, first[3]];
    const next = rollOffers(3, 0, 4, keep, 0, false, seeded(7));
    expect(next[1]).toBe(first[1]);
    expect(next[3]).toBe(first[3]);
    expect(next).toHaveLength(4);
  });

  it('keeps every offer when all of them are locked', () => {
    const first = rollOffers(2, 0, 4, [], 0, false, seeded(8));
    expect(rollOffers(3, 0, 4, first, 0, false, seeded(9))).toEqual(first);
  });
});

describe('locked offers in the next shop', () => {
  const offer = (key: string, wave: number, discount = 0): Offer => ({ key, price: offerPrice(item(key), wave, discount) });

  it('get the price of the new wave, not the one they were locked at', () => {
    const keep = carryLocked([offer('trigger', 1)], [true], 4, 4, 0);
    expect(keep[0]).toEqual({ key: 'trigger', price: offerPrice(item('trigger'), 4) });
    expect(keep[0]!.price).toBe(17);
  });

  it('lose the Iron Will discount in the shop after it', () => {
    const keep = carryLocked([offer('magnet', 3, 0.25)], [true], 4, 4, 0);
    expect(keep[0]!.price).toBe(offerPrice(item('magnet'), 4));
  });

  it('keep a locked 5th offer from Silence when the shop is back to 4', () => {
    const offers = ['bandage', 'boots', 'vest', 'spyglass', 'w-pistol'].map((k) => offer(k, 3));
    const keep = carryLocked(offers, [false, false, false, false, true], 4, 4, 0);
    expect(keep).toHaveLength(4);
    expect(keep.filter(Boolean).map((o) => o!.key)).toEqual(['w-pistol']);
    const next = rollOffers(4, 0, keep.length, keep, 0, false, seeded(10));
    expect(next.map((o) => o.key)).toContain('w-pistol');
  });

  it('get one more place when all 5 were locked after Silence', () => {
    const offers = ['bandage', 'boots', 'vest', 'spyglass', 'w-pistol'].map((k) => offer(k, 3));
    const keep = carryLocked(offers, [true, true, true, true, true], 4, 4, 0);
    expect(keep.map((o) => o!.key)).toEqual(['bandage', 'boots', 'vest', 'spyglass', 'w-pistol']);
  });

  it('do not keep bought (empty) or unlocked offers', () => {
    const keep = carryLocked([{ key: '', price: 0 }, offer('boots', 2)], [true, false], 4, 3, 0);
    expect(keep).toEqual([null, null, null, null]);
  });
});
