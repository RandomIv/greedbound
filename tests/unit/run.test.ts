import { describe, expect, it } from 'vitest';
import { newRun, run, setRun } from '../../src/logic/run.ts';
import { HEROES } from '../../src/data/index.ts';

describe('a new run', () => {
  it.each(HEROES.map((h) => [h.key, h.weapon] as const))('%s starts with only the %s and nothing else', (hero, weapon) => {
    const r = newRun(hero, weapon);
    expect(r.hero).toBe(hero);
    expect(r.weapons).toEqual([weapon]);
    expect(r.items).toEqual([]);
    expect(r.earned).toBe(0);
    expect(r.contractsDone).toBe(0);
    expect(r.contract).toBeNull();
    expect(r.lastContract).toBeNull();
    expect(r.offers).toEqual([]);
    expect(r.locked).toEqual([]);
    expect(r.rerolls).toBe(0);
    expect(r.discount).toBe(0);
    expect(r.freeRerolls).toBe(0);
    expect(r.extraOffers).toBe(0);
    expect(r.guaranteedRare).toBe(false);
  });

  it('two new runs share nothing', () => {
    const a = newRun('mercenary', 'pistol');
    const b = newRun('mercenary', 'pistol');
    a.items.push('bandage');
    a.weapons.push('rifle');
    expect(b.items).toEqual([]);
    expect(b.weapons).toEqual(['pistol']);
  });

  it('setRun makes it the run the whole game reads', () => {
    const r = newRun('sharpshooter', 'rifle');
    setRun(r);
    expect(run).toBe(r); // `run` is a live binding: every module that imports it sees the new run
  });
});
