import fc from 'fast-check';
import { describe, it } from 'vitest';
import {
  barrelCount, damageScale, eliteChance, enemiesInWave, enemyDamage, enemyHp,
  hpScale, isGuardianWave, lavaPoolCount, spawnInterval, spikeTrapCount, waveLength,
} from '../../src/logic/scaling.ts';
import { pickEnemy, pickWeighted, unlockedEnemies } from '../../src/logic/spawning.ts';
import { ENEMIES } from '../../src/data/index.ts';
import { REGULAR_KINDS } from '../helpers/names.ts';
import { anyWave, roll, wave } from './arbitraries.ts';

const RUNS = { numRuns: 500 };
const base = fc.integer({ min: 1, max: 2000 });

describe('enemy scaling (property-based)', () => {
  it('HP and damage multipliers grow with every wave', () => {
    fc.assert(fc.property(anyWave, (n) => hpScale(n + 1) > hpScale(n) && damageScale(n + 1) > damageScale(n)), RUNS);
  });

  it('enemies per wave and wave length never go down, and a wave never lasts over 60 s', () => {
    fc.assert(
      fc.property(anyWave, (n) => enemiesInWave(n + 1) >= enemiesInWave(n) && waveLength(n + 1) >= waveLength(n) && waveLength(n) <= 60),
      RUNS,
    );
  });

  it('a stronger wave never makes a real enemy weaker, and elites always have more HP', () => {
    fc.assert(
      fc.property(fc.constantFrom(...REGULAR_KINDS), anyWave, (kind, n) => {
        const e = ENEMIES[kind];
        return (
          enemyHp(e.hp, n + 1, false) >= enemyHp(e.hp, n, false) &&
          enemyDamage(e.damage, n + 1) >= enemyDamage(e.damage, n) &&
          enemyHp(e.hp, n, true) > enemyHp(e.hp, n, false)
        );
      }),
      RUNS,
    );
  });

  it('scaled HP and damage are whole numbers, never below the base values', () => {
    fc.assert(
      fc.property(base, anyWave, fc.boolean(), (b, n, elite) => {
        const hp = enemyHp(b, n, elite);
        const dmg = enemyDamage(b, n);
        return Number.isInteger(hp) && Number.isInteger(dmg) && hp >= b && dmg >= b;
      }),
      RUNS,
    );
  });

  it('elite chance is a probability that never goes down during a run', () => {
    fc.assert(fc.property(wave, (n) => eliteChance(n) >= 0 && eliteChance(n) <= 1 && (n === 15 || eliteChance(n + 1) >= eliteChance(n))), RUNS);
  });

  it('regular waves always have a positive spawn interval', () => {
    fc.assert(fc.property(wave, (n) => isGuardianWave(n) || spawnInterval(n) > 0), RUNS);
  });

  it('hazard counts stay in their ranges on any wave (barrels 3-6, spike groups 3-8, lava pools 1-4)', () => {
    fc.assert(
      fc.property(anyWave, (n) => {
        const b = barrelCount(n);
        const s = spikeTrapCount(n);
        const l = lavaPoolCount(n);
        return b >= 3 && b <= 6 && s >= 3 && s <= 8 && l >= 1 && l <= 4;
      }),
      RUNS,
    );
  });
});

describe('spawning (property-based)', () => {
  it('only ever spawns a type that is unlocked on that wave', () => {
    fc.assert(
      fc.property(wave, roll, (n, r) => {
        const kind = pickEnemy(n, r);
        return unlockedEnemies(n).includes(kind) && ENEMIES[kind].firstWave! <= n;
      }),
      RUNS,
    );
  });

  it('a weighted pick always returns one of the items', () => {
    fc.assert(
      fc.property(fc.array(fc.double({ min: 0.01, max: 100, noNaN: true }), { minLength: 1, maxLength: 10 }), roll, (weights, r) => {
        const items = weights.map((_, i) => i);
        return items.includes(pickWeighted(items, (i) => weights[i], r));
      }),
      RUNS,
    );
  });
});
