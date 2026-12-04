import { beforeEach, describe, expect, it } from 'vitest';
import { applyItem, itemMaxHp } from '../../src/logic/items.ts';
import { allModifiers, clearModifiers } from '../../src/logic/modifiers.ts';
import { getStat } from '../../src/logic/stats.ts';
import { heroDef } from '../../src/data/index.ts';

const merc = heroDef('mercenary');

beforeEach(() => clearModifiers());

describe('applying a bought item', () => {
  it('adds its stat modifiers', () => {
    applyItem('iron-plate', 0);
    expect(getStat(merc, 'armor')).toBe(3);
    expect(getStat(merc, 'speed')).toBe(81);
  });

  it('stacks when the same item is bought twice (each copy has its own source)', () => {
    applyItem('quick-hands', 0);
    applyItem('quick-hands', 1);
    expect(getStat(merc, 'attackSpeed')).toBeCloseTo(1.24, 10);
    expect(new Set(allModifiers().map((m) => m.source))).toEqual(new Set(['item:quick-hands:0', 'item:quick-hands:1']));
  });

  it('matches the GDD examples', () => {
    applyItem('boots', 0); // Worn Boots: +6 move speed
    applyItem('herbs', 1); // Herb Pouch: +0.25 HP per second
    applyItem('magnet', 2); // Rusty Magnet: +20% pickup radius
    applyItem('torch-oil', 3); // Torch Oil: 8% chance to set enemies on fire
    applyItem('purse', 4); // Fat Purse: 15% chance a coin counts twice
    expect(getStat(merc, 'speed')).toBe(91);
    expect(getStat(merc, 'regen')).toBe(0.25);
    expect(getStat(merc, 'pickup')).toBeCloseTo(57.6, 10);
    expect(getStat(merc, 'burn')).toBe(0.08);
    expect(getStat(merc, 'greed')).toBe(0.15);
  });

  it('Twin Fang (legendary): +1 bullet per shot, +15% attack speed', () => {
    applyItem('twin-fang', 0);
    expect(getStat(merc, 'projectiles')).toBe(1);
    expect(getStat(merc, 'attackSpeed')).toBeCloseTo(1.15, 10);
  });

  it('Crown of Greed: 50% greed, +20 luck', () => {
    applyItem('greed-crown', 0);
    expect(getStat(merc, 'greed')).toBe(0.5);
    expect(getStat(merc, 'luck')).toBe(0.2);
  });

  it('does nothing for weapons (they go to the arsenal instead) or unknown keys', () => {
    applyItem('w-rifle', 0);
    applyItem('no-such-item', 1);
    expect(allModifiers()).toEqual([]);
  });
});

describe('max HP an item adds (the hero heals by that much when he buys it)', () => {
  it.each([
    ['bandage', 3],
    ['heart-stone', 8],
    ['troll-blood', 5],
    ['dragon-heart', 20],
    ['berserk-mask', -5],
    ['boots', 0],
    ['w-pistol', 0],
    ['no-such-item', 0],
  ])('%s: %i', (key, hp) => {
    expect(itemMaxHp(key)).toBe(hp);
  });
});
