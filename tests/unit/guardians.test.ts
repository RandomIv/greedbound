import { describe, expect, it } from 'vitest';
import { mawMove, mawStage, sentinelMove, wardenMove } from '../../src/logic/guardians.ts';
import type { MawStage } from '../../src/logic/guardians.ts';

// `count` is how many attacks the guardian has started, including this one (the first attack is 1).

describe('Sentinel', () => {
  it('every third attack calls up crawlers', () => {
    expect([3, 6, 9, 12].map((n) => sentinelMove(n, 0))).toEqual(['summon', 'summon', 'summon', 'summon']);
  });

  it('slams when the hero is close, throws rocks when he is far', () => {
    expect(sentinelMove(1, 50)).toBe('slam');
    expect(sentinelMove(2, 99)).toBe('slam');
    expect(sentinelMove(1, 100)).toBe('rocks');
    expect(sentinelMove(4, 300)).toBe('rocks');
  });
});

describe('Warden', () => {
  it('every fourth attack calls bats', () => {
    expect([4, 8, 12].map((n) => wardenMove(n, 0))).toEqual(['summon', 'summon', 'summon']);
  });

  it('fires rune rings every other attack, and whenever the hero is far', () => {
    expect(wardenMove(2, 0)).toBe('runes');
    expect(wardenMove(6, 0)).toBe('runes');
    expect(wardenMove(1, 171)).toBe('runes');
  });

  it('shield bashes when the hero is close', () => {
    expect(wardenMove(1, 100)).toBe('bash');
    expect(wardenMove(3, 170)).toBe('bash');
  });
});

describe('Pit Maw', () => {
  it('phase 1 above 66% HP, phase 2 above 33%, phase 3 below', () => {
    expect(mawStage(1)).toBe(1);
    expect(mawStage(0.67)).toBe(1);
    expect(mawStage(0.66)).toBe(2);
    expect(mawStage(0.5)).toBe(2);
    expect(mawStage(0.34)).toBe(2);
    expect(mawStage(0.33)).toBe(3);
    expect(mawStage(0)).toBe(3);
  });

  const moves = (stage: MawStage): string[] => [0, 1, 2, 3].map((n) => mawMove(stage, n));

  it('phase 1: acid rings and bites only', () => {
    expect(new Set(moves(1))).toEqual(new Set(['ring', 'bite']));
  });

  it('phase 2: adds acid rain', () => {
    expect(moves(2)).toContain('rain');
    expect(moves(2)).not.toContain('summon');
  });

  it('phase 3: also summons elites', () => {
    expect(moves(3)).toContain('summon');
    expect(moves(3)).toContain('rain');
    expect(moves(3)).toContain('ring');
    expect(moves(3)).toContain('bite');
  });

  it('repeats its plan every 4 attacks', () => {
    for (const stage of [1, 2, 3] as MawStage[]) {
      for (let n = 0; n < 4; n++) expect(mawMove(stage, n + 4)).toBe(mawMove(stage, n));
    }
  });
});
