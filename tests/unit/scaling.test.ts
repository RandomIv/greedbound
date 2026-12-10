import { describe, expect, it } from 'vitest';
import {
  barrelCount, damageScale, eliteChance, enemiesInWave, enemyDamage, enemyHp,
  hpScale, isGuardianWave, lavaPoolCount, spawnInterval, spikeTrapCount, waveLength,
} from '../../src/logic/scaling.ts';
import { ENEMIES, RUN } from '../../src/data/index.ts';

// GDD "Enemy scaling": HP(n) = HP_base * (1 + 0.25 (n-1)), Damage(n) = Damage_base * (1 + 0.12 (n-1)),
// Enemies per wave(n) = 15 * 1.12^(n-1). "On wave 14 an enemy has 4.25 times its base HP and about
// 2.6 times its base damage, and about 65 enemies spawn."

const WAVES = Array.from({ length: RUN.waves }, (_, i) => i + 1);

describe('guardian waves', () => {
  it('waves 5, 10 and 15 are guardian fights, every other wave is regular', () => {
    expect(WAVES.filter(isGuardianWave)).toEqual([5, 10, 15]);
  });
});

describe('wave length', () => {
  it('is 20 s on wave 1 and grows by 3 s per wave', () => {
    expect(waveLength(1)).toBe(20);
    expect(waveLength(2)).toBe(23);
    expect(waveLength(6)).toBe(35);
    expect(waveLength(14)).toBe(59);
  });

  it('never goes over 60 s', () => {
    expect(waveLength(15)).toBe(60);
    expect(waveLength(40)).toBe(60);
  });
});

describe('enemy scaling for waves 1, 5 and 14', () => {
  it.each([
    [1, 1, 1, 15],
    [5, 2, 1.48, 24],
    [14, 4.25, 2.56, 65],
  ])('wave %i: HP x%f, damage x%f, %i enemies', (wave, hp, dmg, count) => {
    expect(hpScale(wave)).toBeCloseTo(hp, 10);
    expect(damageScale(wave)).toBeCloseTo(dmg, 10);
    expect(enemiesInWave(wave)).toBe(count);
  });

  it('wave 14 matches the GDD summary (4.25x HP, about 2.6x damage, about 65 enemies)', () => {
    expect(hpScale(14)).toBe(4.25);
    expect(damageScale(14)).toBeCloseTo(2.6, 1);
    expect(enemiesInWave(14)).toBe(65);
  });

  it('applies the multipliers to real enemies, rounded to whole numbers', () => {
    const crawler = ENEMIES.crawler;
    expect(enemyHp(crawler.hp, 1, false)).toBe(24);
    expect(enemyHp(crawler.hp, 5, false)).toBe(48);
    expect(enemyHp(crawler.hp, 14, false)).toBe(102);
    expect(enemyDamage(crawler.damage, 1)).toBe(4);
    expect(enemyDamage(crawler.damage, 14)).toBe(10); // 4 * 2.56 = 10.24
    expect(enemyHp(ENEMIES.brute.hp, 14, false)).toBe(340);
  });

  it('elites have triple HP (GDD: "x3 HP")', () => {
    expect(RUN.elite.hpMultiplier).toBe(3);
    expect(enemyHp(ENEMIES.crawler.hp, 1, true)).toBe(72);
    expect(enemyHp(ENEMIES.bat.hp, 6, true)).toBe(Math.round(8 * 2.25 * 3));
  });
});

describe('spawn interval', () => {
  it("spreads the wave's enemies over the wave minus the quiet end", () => {
    // wave 1: 20 s, the last 2 s quiet, 15 enemies -> one every 1.2 s
    expect(spawnInterval(1)).toBe(1200);
    for (const n of WAVES.filter((w) => !isGuardianWave(w))) {
      expect(spawnInterval(n) * enemiesInWave(n)).toBeCloseTo((waveLength(n) - RUN.quietEndSeconds) * 1000, 6);
    }
  });
});

describe('elite chance', () => {
  it('is 0 before wave 6', () => {
    for (const n of [1, 2, 3, 4, 5]) expect(eliteChance(n)).toBe(0);
  });

  it('is 5% on wave 6 and rises by 1% per wave', () => {
    expect(eliteChance(6)).toBeCloseTo(0.05, 10);
    expect(eliteChance(7)).toBeCloseTo(0.06, 10);
    expect(eliteChance(14)).toBeCloseTo(0.13, 10);
  });
});

describe('hazard counts per wave', () => {
  it('places 3 to 6 powder barrels on dirt waves', () => {
    expect([1, 2, 3, 4, 5].map(barrelCount)).toEqual([3, 3, 4, 4, 5]);
    for (const n of WAVES) {
      expect(barrelCount(n)).toBeGreaterThanOrEqual(3);
      expect(barrelCount(n)).toBeLessThanOrEqual(6);
    }
  });

  it('arms 3 spike groups on wave 6 and one more each wave (no more than the 8 groups there are)', () => {
    expect([6, 7, 8, 9, 10].map(spikeTrapCount)).toEqual([3, 4, 5, 6, 7]);
    expect(spikeTrapCount(30)).toBe(8);
  });

  it('allows 1 lava pool at once on wave 11, rising to 4', () => {
    expect([11, 12, 13, 14, 15].map(lavaPoolCount)).toEqual([1, 2, 3, 4, 4]);
  });
});
