import { beforeEach, describe, expect, it } from 'vitest';
import {
  contractDef, finishContract, freeUpgrade, noContract, offerContracts, resetWaveMods, signContract, waveMods,
} from '../../src/logic/contracts.ts';
import type { WaveMods } from '../../src/logic/contracts.ts';
import { allModifiers, clearModifiers } from '../../src/logic/modifiers.ts';
import { getStat } from '../../src/logic/stats.ts';
import { applyItem } from '../../src/logic/items.ts';
import { newRun } from '../../src/logic/run.ts';
import type { RunState } from '../../src/logic/run.ts';
import { CONTRACTS, ITEMS, heroDef } from '../../src/data/index.ts';
import type { ContractKey } from '../../src/types.ts';
import { CONTRACT_KEYS } from '../helpers/names.ts';
import { ALMOST_ONE, seeded, sequence } from '../helpers/rng.ts';

const FRESH: WaveMods = {
  enemies: 1, enemySpeed: 1, seconds: 0, hazards: 1, elites: 0, coins: 1,
  darkness: false, noShrines: false, chestEveryElite: false,
};
const merc = heroDef('mercenary');
let run: RunState;

beforeEach(() => {
  clearModifiers();
  resetWaveMods();
  run = newRun('mercenary', 'pistol');
});

describe('contract offers', () => {
  it('are two different contracts', () => {
    const rand = seeded(11);
    for (let k = 0; k < 500; k++) {
      const [a, b] = offerContracts(null, rand);
      expect(a.key).not.toBe(b.key);
    }
  });

  it.each(CONTRACT_KEYS)('never offer %s again right after it was signed', (last) => {
    const rand = seeded(last.length * 31);
    for (let k = 0; k < 300; k++) {
      const offers = offerContracts(last, rand);
      expect(offers.map((c) => c.key)).not.toContain(last);
      expect(offers[0].key).not.toBe(offers[1].key);
    }
  });

  it('stay valid at the very ends of the random range', () => {
    for (const r of [0, ALMOST_ONE]) {
      const [a, b] = offerContracts('horde', () => r);
      expect(a.key).not.toBe(b.key);
      expect([a.key, b.key]).not.toContain('horde');
    }
  });

  it('can offer every contract', () => {
    const seen = new Set<ContractKey>();
    const rand = seeded(12);
    for (let k = 0; k < 500; k++) for (const c of offerContracts(null, rand)) seen.add(c.key);
    expect([...seen].sort()).toEqual([...CONTRACT_KEYS].sort());
  });

  it('are the same for the same rolls', () => {
    expect(offerContracts('tax', sequence([0.3, 0.7]))).toEqual(offerContracts('tax', sequence([0.3, 0.7])));
  });
});

describe('signing and finishing each contract', () => {
  it('starts every wave with no contract effects', () => {
    expect(waveMods).toEqual(FRESH);
  });

  it('Bloodlust: enemies 30% faster, coins x2 this wave', () => {
    signContract(run, 'bloodlust', 50);
    expect(waveMods).toEqual({ ...FRESH, enemySpeed: 1.3, coins: 2 });
  });

  it('Darkness: only a small lit circle, coins x1.5 this wave', () => {
    signContract(run, 'darkness', 50);
    expect(waveMods).toEqual({ ...FRESH, darkness: true, coins: 1.5 });
  });

  it('Iron Will: no regeneration or heal on kill during the wave, next shop 25% cheaper', () => {
    applyItem('troll-blood', 0); // +0.6 HP/s
    applyItem('fang', 1); // 10% heal on kill
    expect(getStat(merc, 'regen')).toBeCloseTo(0.6, 10);
    signContract(run, 'ironWill', 50);
    expect(getStat(merc, 'regen')).toBe(0);
    expect(getStat(merc, 'healOnKill')).toBe(0);
    expect(run.discount).toBe(0);
    finishContract(run);
    expect(getStat(merc, 'regen')).toBeCloseTo(0.6, 10);
    expect(getStat(merc, 'healOnKill')).toBeCloseTo(0.1, 10);
    expect(run.discount).toBe(0.25);
  });

  it('Horde: 50% more enemies, coins x1.3 and 1 free reroll', () => {
    signContract(run, 'horde', 50);
    expect(waveMods).toEqual({ ...FRESH, enemies: 1.5, coins: 1.3 });
    finishContract(run);
    expect(run.freeRerolls).toBe(1);
  });

  it('Glass Cannon: hero takes 50% more damage and deals 30% more', () => {
    signContract(run, 'glassCannon', 50);
    expect(getStat(merc, 'damageTaken')).toBeCloseTo(1.5, 10);
    expect(getStat(merc, 'damage')).toBeCloseTo(1.05 * 1.3, 10);
    finishContract(run);
    expect(getStat(merc, 'damageTaken')).toBe(1);
    expect(getStat(merc, 'damage')).toBeCloseTo(1.05, 10);
  });

  it('Overtime: wave 15 s longer, a guaranteed Rare offer in the next shop', () => {
    signContract(run, 'overtime', 50);
    expect(waveMods).toEqual({ ...FRESH, seconds: 15 });
    finishContract(run);
    expect(run.guaranteedRare).toBe(true);
  });

  it('Volatile: twice the hazards, coins x1.5 this wave', () => {
    signContract(run, 'volatile', 50);
    expect(waveMods).toEqual({ ...FRESH, hazards: 2, coins: 1.5 });
  });

  it('Elite Hunt: two extra elites, every elite drops a chest', () => {
    signContract(run, 'eliteHunt', 50);
    expect(waveMods).toEqual({ ...FRESH, elites: 2, chestEveryElite: true });
  });

  it('Silence: no shrines this wave, 5 offers in the next shop instead of 4', () => {
    signContract(run, 'silence', 50);
    expect(waveMods).toEqual({ ...FRESH, noShrines: true });
    finishContract(run);
    expect(run.extraOffers).toBe(1);
  });

  it('Tax: lose 20% of your coins right away (what is left is rounded down)', () => {
    expect(signContract(run, 'tax', 100)).toBe(80);
    expect(signContract(run, 'tax', 7)).toBe(5);
    expect(signContract(run, 'tax', 0)).toBe(0);
    expect(waveMods).toEqual(FRESH);
  });

  it('every contract except Tax leaves the coins alone', () => {
    for (const key of CONTRACT_KEYS.filter((k) => k !== 'tax')) {
      clearModifiers();
      expect(signContract(run, key, 123)).toBe(123);
    }
  });

  it.each(CONTRACT_KEYS)('%s: the penalty is gone after the wave and the contract is remembered', (key) => {
    signContract(run, key, 100);
    expect(run.contract).toBe(key);
    finishContract(run);
    expect(waveMods).toEqual(FRESH);
    expect(allModifiers().filter((m) => m.source === 'contract')).toEqual([]);
    expect(run.contract).toBeNull();
    expect(run.lastContract).toBe(key);
    expect(run.contractsDone).toBe(1);
  });

  it('signing a second contract drops the wave effects of the first', () => {
    signContract(run, 'bloodlust', 0);
    signContract(run, 'silence', 0);
    expect(waveMods).toEqual({ ...FRESH, noShrines: true });
  });
});

describe('declining', () => {
  it('runs the wave with no modifiers', () => {
    signContract(run, 'horde', 0);
    noContract(run);
    expect(run.contract).toBeNull();
    expect(waveMods).toEqual(FRESH);
  });

  it('gives no reward and lets any contract be offered next time', () => {
    run.lastContract = 'tax';
    noContract(run);
    finishContract(run);
    expect(run.lastContract).toBeNull();
    expect(run.contractsDone).toBe(0);
    expect(run.discount).toBe(0);
    expect(run.freeRerolls).toBe(0);
    expect(run.extraOffers).toBe(0);
    expect(run.guaranteedRare).toBe(false);
  });
});

describe('Tax reward: a free random stat item', () => {
  const pool = ITEMS.filter((i) => i.kind === 'item' && (i.rarity === 'common' || i.rarity === 'uncommon'));

  it('is always a common or uncommon stat item, never a weapon', () => {
    const rand = seeded(13);
    for (let k = 0; k < 500; k++) {
      const key = freeUpgrade(rand);
      const def = ITEMS.find((i) => i.key === key)!;
      expect(def.kind).toBe('item');
      expect(['common', 'uncommon']).toContain(def.rarity);
    }
  });

  it('can be any of those items', () => {
    const keys = pool.map((_, k) => freeUpgrade(() => (k + 0.5) / pool.length));
    expect(new Set(keys).size).toBe(pool.length);
    expect(pool.map((i) => i.key)).toContain(freeUpgrade(() => ALMOST_ONE));
  });
});

describe('contract data', () => {
  it('has a definition for every contract key', () => {
    for (const key of CONTRACT_KEYS) expect(contractDef(key).key).toBe(key);
    expect(CONTRACTS).toHaveLength(10);
  });
});
