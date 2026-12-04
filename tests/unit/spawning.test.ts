import { describe, expect, it } from 'vitest';
import { pickEnemy, pickWeighted, unlockedEnemies } from '../../src/logic/spawning.ts';
import { ENEMIES } from '../../src/data/index.ts';
import type { RegularKind } from '../../src/types.ts';
import { ALMOST_ONE, seeded } from '../helpers/rng.ts';

describe('enemy types by wave (GDD "Enemies": first wave)', () => {
  it.each<[number, RegularKind[]]>([
    [1, ['crawler']],
    [2, ['crawler']],
    [3, ['crawler', 'bat']],
    [5, ['crawler', 'bat', 'spitter']],
    [7, ['crawler', 'bat', 'spitter', 'brute']],
    [9, ['crawler', 'bat', 'spitter', 'brute', 'splitter']],
    [15, ['crawler', 'bat', 'spitter', 'brute', 'splitter']],
  ])('wave %i: %j', (wave, kinds) => {
    expect(unlockedEnemies(wave)).toEqual(kinds);
  });

  it('only crawlers come on wave 1, whatever the roll', () => {
    for (const r of [0, 0.3, 0.7, ALMOST_ONE]) expect(pickEnemy(1, r)).toBe('crawler');
  });

  it('never sends a type before its first wave', () => {
    const rand = seeded(21);
    for (let wave = 1; wave <= 15; wave++) {
      for (let k = 0; k < 300; k++) {
        const kind = pickEnemy(wave, rand());
        expect(ENEMIES[kind].firstWave!).toBeLessThanOrEqual(wave);
      }
    }
  });

  it('picks types by weight, so early types stay common (wave 9, 30 000 seeded rolls)', () => {
    const kinds = unlockedEnemies(9);
    const total = kinds.reduce((s, k) => s + ENEMIES[k].weight!, 0);
    const counts = Object.fromEntries(kinds.map((k) => [k, 0])) as Record<RegularKind, number>;
    const rand = seeded(22);
    const N = 30_000;
    for (let k = 0; k < N; k++) counts[pickEnemy(9, rand())] += 1;
    for (const k of kinds) expect(Math.abs(counts[k] / N - ENEMIES[k].weight! / total)).toBeLessThan(0.015);
    expect(counts.crawler).toBeGreaterThan(counts.splitter);
  });
});

describe('weighted pick', () => {
  const items = ['a', 'b', 'c'];
  const weight = (s: string): number => ({ a: 1, b: 2, c: 1 })[s]!;

  it('maps the roll onto the weights in order', () => {
    expect(pickWeighted(items, weight, 0)).toBe('a');
    expect(pickWeighted(items, weight, 0.24)).toBe('a');
    expect(pickWeighted(items, weight, 0.26)).toBe('b');
    expect(pickWeighted(items, weight, 0.74)).toBe('b');
    expect(pickWeighted(items, weight, 0.76)).toBe('c');
    expect(pickWeighted(items, weight, ALMOST_ONE)).toBe('c');
  });

  it('never picks an item with weight 0', () => {
    const w = (s: string): number => (s === 'b' ? 0 : 1);
    for (let r = 0; r < 1; r += 0.01) expect(pickWeighted(items, w, r)).not.toBe('b');
  });
});
