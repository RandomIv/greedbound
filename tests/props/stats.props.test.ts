import fc from 'fast-check';
import { beforeEach, describe, it } from 'vitest';
import { addModifier, applyModifiers, clearModifiers, removeSource } from '../../src/logic/modifiers.ts';
import type { Modifier } from '../../src/logic/modifiers.ts';
import { applyItem } from '../../src/logic/items.ts';
import { getStat } from '../../src/logic/stats.ts';
import { signContract } from '../../src/logic/contracts.ts';
import { newRun } from '../../src/logic/run.ts';
import { SHRINES } from '../../src/data/index.ts';
import type { ContractKey, ShrineKind, StatName } from '../../src/types.ts';
import { NON_NEGATIVE_STATS, SHRINE_KINDS, STAT_NAMES } from '../helpers/names.ts';
import { contractKey, hero, statItemKey } from './arbitraries.ts';

const RUNS = { numRuns: 500 };
const close = (a: number, b: number): boolean => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));

beforeEach(() => clearModifiers());

/** a whole build: items bought (any number of each), shrine buffs taken, maybe a contract signed */
const build = fc.record({
  hero,
  items: fc.array(statItemKey, { maxLength: 60 }),
  shrines: fc.subarray([...SHRINE_KINDS]),
  contract: fc.option(contractKey, { nil: null }),
});

interface Build {
  items: string[];
  shrines: ShrineKind[];
  contract: ContractKey | null;
}

function takeShrine(kind: ShrineKind): void {
  for (const m of SHRINES.types[kind].mods) addModifier({ stat: m.stat as StatName, op: m.op as 'add' | 'mul', value: m.value, source: `shrine:${kind}` });
}

function apply(b: Build): void {
  clearModifiers();
  b.items.forEach((key, n) => applyItem(key, n));
  b.shrines.forEach(takeShrine);
  if (b.contract) signContract(newRun('mercenary', 'pistol'), b.contract, 0);
}

describe('hero stats (property-based)', () => {
  it('no build can push a stat below its floor: max HP is a whole number >= 1, the others >= 0', () => {
    fc.assert(
      fc.property(build, (b) => {
        apply(b);
        const hp = getStat(b.hero, 'maxHp');
        return (
          Number.isInteger(hp) && hp >= 1 &&
          NON_NEGATIVE_STATS.every((s) => getStat(b.hero, s) >= 0) &&
          getStat(b.hero, 'damageTaken') > 0 &&
          STAT_NAMES.every((s) => Number.isFinite(getStat(b.hero, s)))
        );
      }),
      RUNS,
    );
  });

  it('the order items were bought in does not change any stat', () => {
    fc.assert(
      fc.property(hero, fc.array(statItemKey, { maxLength: 30 }).chain((keys) => fc.tuple(fc.constant(keys), fc.shuffledSubarray(keys, { minLength: keys.length }))), (h, [keys, shuffled]) => {
        clearModifiers();
        keys.forEach((k, n) => applyItem(k, n));
        const a = STAT_NAMES.map((s) => getStat(h, s));
        clearModifiers();
        shuffled.forEach((k, n) => applyItem(k, n));
        const b = STAT_NAMES.map((s) => getStat(h, s));
        return a.every((v, i) => close(v, b[i]));
      }),
      RUNS,
    );
  });

  it('a stat is always (base + all adds) x all muls', () => {
    const mod = fc.record({
      stat: fc.constantFrom(...STAT_NAMES),
      op: fc.constantFrom('add' as const, 'mul' as const),
      value: fc.double({ min: -5, max: 5, noNaN: true }),
      source: fc.constantFrom('a', 'b', 'c'),
    });
    fc.assert(
      fc.property(fc.double({ min: -100, max: 100, noNaN: true }), fc.array(mod, { maxLength: 20 }), fc.constantFrom(...STAT_NAMES), (base, mods: Modifier[], stat) => {
        clearModifiers();
        mods.forEach(addModifier);
        const mine = mods.filter((m) => m.stat === stat);
        const add = mine.filter((m) => m.op === 'add').reduce((s, m) => s + m.value, 0);
        const mul = mine.filter((m) => m.op === 'mul').reduce((p, m) => p * m.value, 1);
        return close(applyModifiers(base, stat), (base + add) * mul);
      }),
      RUNS,
    );
  });

  it('removing a buff gives back exactly the stats from before it', () => {
    fc.assert(
      fc.property(build, fc.constantFrom(...SHRINE_KINDS), (b, kind) => {
        apply({ ...b, shrines: [] });
        const before = STAT_NAMES.map((s) => getStat(b.hero, s));
        takeShrine(kind);
        removeSource(`shrine:${kind}`);
        const after = STAT_NAMES.map((s) => getStat(b.hero, s));
        return before.every((v, i) => close(v, after[i]));
      }),
      RUNS,
    );
  });
});
