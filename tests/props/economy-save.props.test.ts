import fc from 'fast-check';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { coinValue } from '../../src/logic/economy.ts';
import { resetWaveMods, signContract } from '../../src/logic/contracts.ts';
import { newRun } from '../../src/logic/run.ts';
import type { RunState } from '../../src/logic/run.ts';
import { loadRun, saveRun } from '../../src/logic/save.ts';
import type { RunSave } from '../../src/logic/save.ts';
import { damageTaken, insideEllipse } from '../../src/logic/combat.ts';
import { guideLine } from '../../src/logic/guide.ts';
import { STORY } from '../../src/data/index.ts';
import type { ContractKey } from '../../src/types.ts';
import { HERO_KEYS, WEAPON_KEYS } from '../helpers/names.ts';
import { sequence } from '../helpers/rng.ts';
import { MemoryStorage } from '../helpers/storage.ts';
import { chance, lastContract, roll, rolls, statItemKey } from './arbitraries.ts';

const RUNS = { numRuns: 500 };

describe('coins (property-based)', () => {
  const coinContract = fc.constantFrom<ContractKey | null>(null, 'bloodlust', 'darkness', 'volatile', 'horde');

  beforeEach(() => resetWaveMods());

  it('every coin pays a whole number, at least 1; leftovers stay below 1; nothing is lost or made up', () => {
    fc.assert(
      fc.property(coinContract, chance, fc.array(roll, { minLength: 1, maxLength: 200 }), (contract, greed, rs) => {
        resetWaveMods();
        const run = newRun('mercenary', 'pistol');
        if (contract) signContract(run, contract, 0);
        const mult = contract ? { bloodlust: 2, darkness: 1.5, volatile: 1.5, horde: 1.3 }[contract as string]! : 1;
        let exact = 0;
        for (const r of rs) {
          const paid = coinValue(run, greed, r);
          if (!Number.isInteger(paid) || paid < 1) return false;
          exact += mult * (r < greed ? 2 : 1); // greed makes the coin count twice
        }
        // what was paid plus what is carried over is what the coins were worth
        return run.coinCarry >= 0 && run.coinCarry < 1 && Math.abs(run.earned + run.coinCarry - exact) < 1e-6;
      }),
      RUNS,
    );
  });

  it('greed never lowers what the hero gets', () => {
    fc.assert(
      fc.property(coinContract, chance, fc.array(roll, { minLength: 1, maxLength: 100 }), (contract, greed, rs) => {
        const total = (g: number): number => {
          resetWaveMods();
          const run = newRun('mercenary', 'pistol');
          if (contract) signContract(run, contract, 0);
          return rs.reduce((s, r) => s + coinValue(run, g, r), 0);
        };
        return total(greed) >= total(0);
      }),
      RUNS,
    );
  });
});

describe('saving (property-based)', () => {
  beforeEach(() => vi.stubGlobal('localStorage', new MemoryStorage()));
  afterEach(() => vi.unstubAllGlobals());

  const offer = fc.record({ key: fc.oneof(statItemKey, fc.constant('')), price: fc.integer({ min: 0, max: 500 }) });
  const runState: fc.Arbitrary<RunState> = fc.record({
    hero: fc.constantFrom(...HERO_KEYS),
    weapons: fc.array(fc.constantFrom(...WEAPON_KEYS), { minLength: 1, maxLength: 3 }),
    items: fc.array(statItemKey, { maxLength: 40 }),
    earned: fc.nat(),
    contractsDone: fc.nat({ max: 14 }),
    contract: lastContract,
    lastContract,
    usedLines: fc.array(fc.string()),
    coinCarry: fc.double({ min: 0, max: 1, maxExcluded: true, noNaN: true }),
    offers: fc.array(offer, { maxLength: 5 }),
    locked: fc.array(fc.boolean(), { maxLength: 5 }),
    rerolls: fc.nat({ max: 50 }),
    discount: fc.constantFrom(0, 0.25),
    freeRerolls: fc.nat({ max: 5 }),
    extraOffers: fc.nat({ max: 1 }),
    guaranteedRare: fc.boolean(),
  });
  const save: fc.Arbitrary<RunSave> = fc.record({
    run: runState,
    nextWave: fc.integer({ min: 2, max: 15 }),
    layer: fc.integer({ min: 0, max: 2 }),
    money: fc.nat(),
    kills: fc.nat(),
    hp: fc.integer({ min: 1, max: 200 }),
  });

  it('saving and loading any run gives back the same run', () => {
    fc.assert(
      fc.property(save, (s) => {
        saveRun(s);
        expect(loadRun()).toEqual(s);
      }),
      RUNS,
    );
  });
});

describe('combat (property-based)', () => {
  const amount = fc.double({ min: 0, max: 1000, noNaN: true });
  const armor = fc.integer({ min: 0, max: 100 });

  it('a hit always does a whole number of damage, at least 1', () => {
    fc.assert(fc.property(amount, armor, (a, ar) => Number.isInteger(damageTaken(a, ar)) && damageTaken(a, ar) >= 1), RUNS);
  });

  it('more armor never means more damage', () => {
    fc.assert(fc.property(amount, armor, (a, ar) => damageTaken(a, ar + 1) <= damageTaken(a, ar)), RUNS);
  });

  it('ellipse areas are symmetric around their centre', () => {
    const c = fc.double({ min: -500, max: 500, noNaN: true });
    const radius = fc.double({ min: 1, max: 200, noNaN: true });
    fc.assert(
      fc.property(c, c, c, c, radius, radius, (px, py, cx, cy, rx, ry) => insideEllipse(px, py, cx, cy, rx, ry) === insideEllipse(2 * cx - px, 2 * cy - py, cx, cy, rx, ry)),
      RUNS,
    );
  });
});

describe("the guide's lines (property-based)", () => {
  it('in a run, a layer line is never repeated (a layer has 10 lines and at most 3 regular shops)', () => {
    // After all 10 lines of a layer are used the guide starts reusing them, but a run never gets
    // there: shops before waves 2-4, 7-9 and 12-14 use layer lines, the others are story lines.
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 2 }), rolls, fc.integer({ min: 1, max: 10 }), (layer, r, visits) => {
        const run = newRun('mercenary', 'pistol');
        const rand = sequence(r);
        const all = (STORY.waveLines as Record<string, string[]>)[String(layer)];
        const said: string[] = [];
        for (let v = 0; v < visits; v++) said.push(guideLine(run, 2 + layer * 5, layer, rand).text);
        return new Set(said).size === said.length && said.every((t) => all.includes(t));
      }),
      RUNS,
    );
  });
});
