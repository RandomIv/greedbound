import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { canBuy, offerPrice, rarityChances, rerollCost, rollOffers, rollRarity, sellPrice } from '../../src/logic/shop.ts';
import type { Offer } from '../../src/logic/run.ts';
import { ITEMS, SHOP, itemDef } from '../../src/data/index.ts';
import { RARITIES } from '../helpers/names.ts';
import { sequence } from '../helpers/rng.ts';
import { anyWave, chance, item, money, roll, rolls, wave } from './arbitraries.ts';

const RUNS = { numRuns: 500 };
const isWhole = (n: number): boolean => Number.isInteger(n);

describe('shop prices (property-based)', () => {
  it('an offer always costs a whole number of coins, at least 1, for any wave and discount', () => {
    fc.assert(
      fc.property(item, anyWave, chance, (i, w, d) => {
        const p = offerPrice(i, w, d);
        return isWhole(p) && p >= 1;
      }),
      RUNS,
    );
  });

  it('prices never go down as the waves go up', () => {
    fc.assert(
      fc.property(item, anyWave, chance, (i, w, d) => offerPrice(i, w + 1, d) >= offerPrice(i, w, d)),
      RUNS,
    );
  });

  it('a discount never makes an offer more expensive', () => {
    fc.assert(
      fc.property(item, anyWave, chance, (i, w, d) => offerPrice(i, w, d) <= offerPrice(i, w)),
      RUNS,
    );
  });

  it('a reroll always costs something, +1 per reroll in the same shop, and more on later waves', () => {
    fc.assert(
      fc.property(anyWave, fc.integer({ min: 0, max: 1000 }), (w, n) => {
        const c = rerollCost(w, n);
        return isWhole(c) && c > 0 && rerollCost(w, n + 1) === c + 1 && rerollCost(w + 1, n) > c;
      }),
      RUNS,
    );
  });

  it('a weapon sells for half its price (rounded down): never negative, never more than it costs', () => {
    fc.assert(
      fc.property(item, anyWave, (i, w) => {
        const sell = sellPrice(i, w);
        const buy = offerPrice(i, w);
        return isWhole(sell) && sell >= 0 && sell <= buy && Math.abs(2 * sell - buy) <= 1;
      }),
      RUNS,
    );
  });

  it('buying never leaves the hero in debt, and never goes past 3 weapons', () => {
    fc.assert(
      fc.property(money, item, wave, fc.integer({ min: 1, max: 3 }), (m, i, w, weapons) => {
        const offer: Offer = { key: i.key, price: offerPrice(i, w) };
        if (!canBuy(m, offer, i, weapons)) return true;
        return m - offer.price >= 0 && (i.kind !== 'weapon' || weapons + 1 <= SHOP.weaponSlots);
      }),
      RUNS,
    );
  });
});

describe('rarity chances (property-based)', () => {
  const luck = fc.double({ min: 0, max: 10, noNaN: true });

  it('are all between 0 and 1 and add up to 1, for any wave and any luck', () => {
    fc.assert(
      fc.property(fc.integer({ min: -10, max: 200 }), luck, (w, l) => {
        const ch = rarityChances(w, l);
        const sum = RARITIES.reduce((s, r) => s + ch[r], 0);
        return RARITIES.every((r) => ch[r] >= 0 && ch[r] <= 1) && Math.abs(sum - 1) < 1e-9;
      }),
      RUNS,
    );
  });

  it('luck never lowers the chance of a rare or legendary offer', () => {
    fc.assert(
      fc.property(wave, luck, luck, (w, a, b) => {
        const [lo, hi] = a <= b ? [a, b] : [b, a];
        return rarityChances(w, hi).rare >= rarityChances(w, lo).rare && rarityChances(w, hi).legendary >= rarityChances(w, lo).legendary;
      }),
      RUNS,
    );
  });

  it('a roll never gives a rarity that has a 0% chance (e.g. no Rare on wave 1)', () => {
    fc.assert(
      // rolls within 1e-12 of 1 are left out: there the four chances can add up to 0.9999999999999999
      // and the roll falls back to Common, which is fine but not what this checks
      fc.property(wave, luck, fc.double({ min: 0, max: 1 - 1e-12, noNaN: true }), (w, l, r) => rarityChances(w, l)[rollRarity(rarityChances(w, l), r)] > 0),
      RUNS,
    );
  });
});

describe('rolling offers (property-based)', () => {
  const setup = fc.record({
    wave,
    luck: fc.double({ min: 0, max: 2, noNaN: true }),
    count: fc.integer({ min: 4, max: 5 }),
    discount: fc.constantFrom(0, 0.25),
    rare: fc.boolean(),
    lockMask: fc.array(fc.boolean(), { minLength: 5, maxLength: 5 }),
    first: rolls,
    second: rolls,
  });

  it('always gives `count` real offers at the right price, keeps locked ones in place, and honours a guaranteed Rare', () => {
    fc.assert(
      fc.property(setup, (s) => {
        const before = rollOffers(s.wave, s.luck, s.count, [], 0, false, sequence(s.first));
        const keep = before.map((o, i) => (s.lockMask[i] ? o : null));
        const after = rollOffers(s.wave, s.luck, s.count, keep, s.discount, s.rare, sequence(s.second));

        expect(after).toHaveLength(s.count);
        after.forEach((o, i) => {
          const def = itemDef(o.key);
          expect(def, o.key).toBeDefined();
          expect(o.price).toBeGreaterThanOrEqual(1);
          if (keep[i]) expect(o).toBe(keep[i]);
          else expect(o.price).toBe(offerPrice(def!, s.wave, s.discount));
        });
        const fresh = after.filter((_, i) => !keep[i]);
        if (s.rare && fresh.length > 0) {
          expect(fresh.some((o) => ['rare', 'legendary'].includes(itemDef(o.key)!.rarity))).toBe(true);
        }
      }),
      RUNS,
    );
  });

  it('a single offer slot always holds an item from the data', () => {
    fc.assert(
      fc.property(wave, roll, roll, (w, a, b) => ITEMS.includes(itemDef(rollOffers(w, 0, 1, [], 0, false, sequence([a, b]))[0].key)!)),
      RUNS,
    );
  });
});
