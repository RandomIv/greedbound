import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { addRunToRecords, clearRun, loadRecords, loadRun, loadSettings, saveRun, saveSettings } from '../../src/logic/save.ts';
import type { RunSave } from '../../src/logic/save.ts';
import { newRun } from '../../src/logic/run.ts';
import { BlockedStorage, MemoryStorage } from '../helpers/storage.ts';

// The game saves to localStorage: the run at the start of every shop, records, and the mute setting.

let storage: MemoryStorage;

beforeEach(() => {
  storage = new MemoryStorage();
  vi.stubGlobal('localStorage', storage);
});

afterEach(() => vi.unstubAllGlobals());

function sampleSave(): RunSave {
  const run = newRun('brawler', 'shotgun');
  run.weapons.push('rifle', 'pistol');
  run.items.push('bandage', 'bandage', 'drill');
  run.earned = 214;
  run.contractsDone = 3;
  run.lastContract = 'horde';
  run.usedLines.push('Coins spend the same down here as up there. Mostly.');
  run.coinCarry = 0.5;
  run.offers = [{ key: 'drill', price: 63 }, { key: '', price: 0 }, { key: 'w-rifle', price: 49 }, { key: 'vest', price: 20 }];
  run.locked = [true, false, false, true];
  run.rerolls = 2;
  run.discount = 0.25;
  run.freeRerolls = 1;
  run.extraOffers = 1;
  run.guaranteedRare = true;
  return { run, nextWave: 7, layer: 1, money: 58, kills: 143, hp: 17 };
}

describe('the saved run', () => {
  it('is empty before anything was saved', () => {
    expect(loadRun()).toBeNull();
  });

  it('loads back exactly as it was saved', () => {
    const s = sampleSave();
    saveRun(s);
    const loaded = loadRun();
    expect(loaded).toEqual(s);
    expect(loaded).not.toBe(s); // a copy, not the live object
  });

  it('is a snapshot: changes to the run after saving are not in the save', () => {
    const s = sampleSave();
    saveRun(s);
    s.run.items.push('twin-fang');
    s.money = 0;
    expect(loadRun()!.run.items).not.toContain('twin-fang');
    expect(loadRun()!.money).toBe(58);
  });

  it('the latest save replaces the old one', () => {
    saveRun(sampleSave());
    const later = sampleSave();
    later.nextWave = 9;
    saveRun(later);
    expect(loadRun()!.nextWave).toBe(9);
  });

  it('is gone after clearRun (the run ended or a new one started)', () => {
    saveRun(sampleSave());
    clearRun();
    expect(loadRun()).toBeNull();
    expect(storage.getItem('greedbound-run')).toBeNull();
  });

  it('ignores a broken save instead of crashing the menu', () => {
    storage.setItem('greedbound-run', '{not json');
    expect(loadRun()).toBeNull();
    storage.setItem('greedbound-run', JSON.stringify({ nextWave: 3 }));
    expect(loadRun()).toBeNull();
    storage.setItem('greedbound-run', JSON.stringify({ run: { weapons: [] }, nextWave: 3 }));
    expect(loadRun()).toBeNull();
  });

  it('uses the storage key the game has always used', () => {
    saveRun(sampleSave());
    expect(storage.getItem('greedbound-run')).not.toBeNull();
  });
});

describe('records', () => {
  it('start at zero', () => {
    expect(loadRecords()).toEqual({ bestWave: 0, runs: 0, kills: 0, wins: { mercenary: 0, brawler: 0, sharpshooter: 0 } });
  });

  it('count runs and kills, and keep the best wave', () => {
    const first = addRunToRecords('mercenary', 6, 120, false);
    expect(first.newBest).toBe(true);
    const second = addRunToRecords('brawler', 4, 80, false);
    expect(second.newBest).toBe(false);
    expect(loadRecords()).toEqual({ bestWave: 6, runs: 2, kills: 200, wins: { mercenary: 0, brawler: 0, sharpshooter: 0 } });
  });

  it('only a higher wave is a new best, not an equal one', () => {
    addRunToRecords('mercenary', 6, 0, false);
    expect(addRunToRecords('mercenary', 6, 0, false).newBest).toBe(false);
    expect(addRunToRecords('mercenary', 7, 0, false).newBest).toBe(true);
  });

  it('count wins per hero', () => {
    addRunToRecords('sharpshooter', 15, 400, true);
    addRunToRecords('sharpshooter', 15, 380, true);
    addRunToRecords('brawler', 15, 390, true);
    addRunToRecords('mercenary', 9, 200, false);
    expect(loadRecords().wins).toEqual({ mercenary: 0, brawler: 1, sharpshooter: 2 });
  });

  it('fill in heroes missing from an older save', () => {
    storage.setItem('greedbound-records', JSON.stringify({ bestWave: 4, runs: 2, kills: 50, wins: { brawler: 1 } }));
    expect(loadRecords()).toEqual({ bestWave: 4, runs: 2, kills: 50, wins: { mercenary: 0, brawler: 1, sharpshooter: 0 } });
  });
});

describe('settings', () => {
  it('sound is on by default', () => {
    expect(loadSettings()).toEqual({ mute: false });
  });

  it('remember mute', () => {
    saveSettings({ mute: true });
    expect(loadSettings()).toEqual({ mute: true });
    saveSettings({ mute: false });
    expect(loadSettings().mute).toBe(false);
  });
});

describe('when the browser blocks storage (private mode)', () => {
  beforeEach(() => vi.stubGlobal('localStorage', new BlockedStorage()));

  it('the game keeps working: nothing throws, everything loads as empty', () => {
    expect(() => saveRun(sampleSave())).not.toThrow();
    expect(() => clearRun()).not.toThrow();
    expect(loadRun()).toBeNull();
    expect(addRunToRecords('mercenary', 3, 10, false).records.runs).toBe(1);
    expect(loadRecords().runs).toBe(0);
    expect(() => saveSettings({ mute: true })).not.toThrow();
    expect(loadSettings()).toEqual({ mute: false });
  });
});
