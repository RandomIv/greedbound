// Random inputs shared by the property-based tests (fast-check).

import fc from 'fast-check';
import { CONTRACTS, HEROES, ITEMS } from '../../src/data/index.ts';
import type { ContractKey } from '../../src/types.ts';

/** a wave the game can be on */
export const wave = fc.integer({ min: 1, max: 15 });

/** any wave, far past the end of a run too */
export const anyWave = fc.integer({ min: 1, max: 200 });

/** a value Math.random() can return: 0 <= r < 1 */
export const roll = fc.double({ min: 0, max: 1, maxExcluded: true, noNaN: true });

/** a list of rolls; pass it to sequence() to get a rand() */
export const rolls = fc.array(roll, { minLength: 1, maxLength: 40 });

export const chance = fc.double({ min: 0, max: 1, noNaN: true });

export const item = fc.constantFrom(...ITEMS);
export const statItemKey = fc.constantFrom(...ITEMS.filter((i) => i.kind === 'item').map((i) => i.key));
export const hero = fc.constantFrom(...HEROES);
export const contractKey = fc.constantFrom(...CONTRACTS.map((c) => c.key));
export const lastContract = fc.option(contractKey, { nil: null }) as fc.Arbitrary<ContractKey | null>;

/** coins in the purse */
export const money = fc.integer({ min: 0, max: 100_000 });
