import fc from 'fast-check';
import { beforeEach, describe, expect, it } from 'vitest';
import { finishContract, noContract, offerContracts, resetWaveMods, signContract, waveMods } from '../../src/logic/contracts.ts';
import { allModifiers, clearModifiers } from '../../src/logic/modifiers.ts';
import { newRun } from '../../src/logic/run.ts';
import { isGuardianWave } from '../../src/logic/scaling.ts';
import { CONTRACTS, RUN } from '../../src/data/index.ts';
import type { ContractKey } from '../../src/types.ts';
import { sequence } from '../helpers/rng.ts';
import { contractKey, lastContract, money, rolls } from './arbitraries.ts';

const RUNS = { numRuns: 1000 };
const FRESH = { enemies: 1, enemySpeed: 1, seconds: 0, hazards: 1, elites: 0, coins: 1, darkness: false, noShrines: false, chestEveryElite: false };

beforeEach(() => {
  clearModifiers();
  resetWaveMods();
});

describe('contract offers (property-based)', () => {
  it('are always two different real contracts, and never the one signed on the last wave', () => {
    fc.assert(
      fc.property(lastContract, rolls, (last, r) => {
        const offers = offerContracts(last, sequence(r));
        return (
          offers.length === 2 &&
          offers.every((c) => CONTRACTS.includes(c)) &&
          offers[0].key !== offers[1].key &&
          offers.every((c) => c.key !== last)
        );
      }),
      RUNS,
    );
  });

  it('over a whole run of choices, no wave offers the contract signed on the wave before', () => {
    // each regular wave from 2: sign offer 0, sign offer 1, or decline; guardian waves get no contract
    const choice = fc.constantFrom(0, 1, -1);
    fc.assert(
      fc.property(fc.array(choice, { minLength: RUN.waves, maxLength: RUN.waves }), rolls, (choices, r) => {
        clearModifiers();
        resetWaveMods();
        const run = newRun('mercenary', 'pistol');
        const rand = sequence(r);
        let signedLastWave: ContractKey | null = null;
        for (let w = 2; w <= RUN.waves; w++) {
          if (isGuardianWave(w)) {
            noContract(run);
            signedLastWave = null;
          } else {
            const offers = offerContracts(run.lastContract, rand);
            if (offers[0].key === offers[1].key) return false;
            if (signedLastWave && offers.some((c) => c.key === signedLastWave)) return false;
            const pick = choices[w - 1];
            if (pick < 0) noContract(run);
            else signContract(run, offers[pick].key, 100);
            signedLastWave = run.contract;
          }
          finishContract(run);
        }
        return true;
      }),
      { numRuns: 300 },
    );
  });
});

describe('signing a contract (property-based)', () => {
  it('never takes more coins than the hero has, never leaves a negative purse, and keeps whole coins', () => {
    fc.assert(
      fc.property(contractKey, money, (key, m) => {
        clearModifiers();
        const left = signContract(newRun('mercenary', 'pistol'), key, m);
        return Number.isInteger(left) && left >= 0 && left <= m;
      }),
      RUNS,
    );
  });

  it('after the wave every penalty is gone, however many contracts were signed before', () => {
    fc.assert(
      fc.property(fc.array(contractKey, { minLength: 1, maxLength: 15 }), (keys) => {
        clearModifiers();
        resetWaveMods();
        const run = newRun('brawler', 'shotgun');
        for (const k of keys) {
          signContract(run, k, 50);
          finishContract(run);
        }
        expect(waveMods).toEqual(FRESH);
        expect(allModifiers().filter((m) => m.source === 'contract')).toEqual([]);
        expect(run.contract).toBeNull();
        expect(run.lastContract).toBe(keys[keys.length - 1]);
        expect(run.contractsDone).toBe(keys.length);
      }),
      { numRuns: 300 },
    );
  });
});
