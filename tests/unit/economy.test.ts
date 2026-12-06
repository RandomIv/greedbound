import { beforeEach, describe, expect, it } from 'vitest';
import { coinValue } from '../../src/logic/economy.ts';
import { resetWaveMods, signContract } from '../../src/logic/contracts.ts';
import { clearModifiers } from '../../src/logic/modifiers.ts';
import { newRun } from '../../src/logic/run.ts';
import type { RunState } from '../../src/logic/run.ts';
import type { ContractKey } from '../../src/types.ts';

// GDD "Coins": "Contracts multiply coin value; the greed stat makes a coin count twice by chance."
// coinValue(run, greed, r): r is the random roll, greed procs when r < greed.

let run: RunState;
const NO_GREED = 0;
const GREED_PROC = 0; // r = 0 is below any greed > 0
const NO_PROC = 0.99;

beforeEach(() => {
  clearModifiers();
  resetWaveMods();
  run = newRun('mercenary', 'pistol');
});

const pick = (n: number, greed = NO_GREED, r = NO_PROC): number[] =>
  Array.from({ length: n }, () => coinValue(run, greed, r));

describe('one coin from the floor', () => {
  it('is worth 1 with no contract and no greed', () => {
    expect(pick(5)).toEqual([1, 1, 1, 1, 1]);
    expect(run.earned).toBe(5);
  });

  it('counts twice when greed procs', () => {
    expect(coinValue(run, 0.15, 0.1)).toBe(2);
    expect(coinValue(run, 0.15, 0.15)).toBe(1); // r must be below the chance
    expect(coinValue(run, 1, NO_PROC)).toBe(2); // 100% greed always procs
  });

  it('is worth 2 under Bloodlust (coins x2)', () => {
    signContract(run, 'bloodlust', 0);
    expect(pick(3)).toEqual([2, 2, 2]);
  });

  it('carries parts of a coin over under x1.5 (Darkness, Volatile)', () => {
    signContract(run, 'darkness', 0);
    expect(pick(4)).toEqual([1, 2, 1, 2]);
    expect(run.coinCarry).toBe(0);
    expect(run.earned).toBe(6);
  });

  it('pays 13 coins for 10 coins under Horde (x1.3)', () => {
    signContract(run, 'horde', 0);
    expect(pick(10).reduce((a, b) => a + b, 0)).toBe(13);
    expect(run.coinCarry).toBeLessThan(1e-9);
  });

  it('pays the normal value again after the contract is over', () => {
    signContract(run, 'bloodlust', 0);
    resetWaveMods();
    expect(pick(2)).toEqual([1, 1]);
  });

  it('adds every coin it pays to the coins earned this run', () => {
    signContract(run, 'horde', 0);
    const paid = pick(7, 0.5, GREED_PROC);
    expect(run.earned).toBe(paid.reduce((a, b) => a + b, 0));
  });
});

describe('greed together with a coin contract', () => {
  // A coin that "counts twice" is worth twice what a normal coin is worth this wave:
  // under Bloodlust (x2) a greedy coin is 2 x 2 = 4 coins, not 2 + 1 = 3.
  const COIN_CONTRACTS: Array<[ContractKey, number]> = [
    ['bloodlust', 2],
    ['darkness', 1.5],
    ['volatile', 1.5],
    ['horde', 1.3],
  ];

  it('a greedy coin counts twice under every coin contract (GDD: "makes a coin count twice")', () => {
    const N = 10;
    const wrong: string[] = [];
    for (const [contract, mult] of COIN_CONTRACTS) {
      // 10 normal coins, then 10 coins that all count twice, each from a fresh run
      run = newRun('mercenary', 'pistol');
      signContract(run, contract, 0);
      const normal = pick(N).reduce((a, b) => a + b, 0);
      run = newRun('mercenary', 'pistol');
      const greedy = pick(N, 1, GREED_PROC).reduce((a, b) => a + b, 0);
      expect(normal).toBe(Math.floor(N * mult + 1e-9));
      if (greedy !== 2 * normal) wrong.push(`${contract} (x${mult}): ${N} greedy coins paid ${greedy}, expected ${2 * normal}`);
    }
    expect(wrong).toEqual([]);
  });
});
