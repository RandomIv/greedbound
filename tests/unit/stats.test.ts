import { beforeEach, describe, expect, it } from 'vitest';
import { addTestUpgrade, getStat, resetTestUpgrades } from '../../src/logic/stats.ts';
import { addModifier, clearModifiers } from '../../src/logic/modifiers.ts';
import { applyItem } from '../../src/logic/items.ts';
import { HEROES, heroDef } from '../../src/data/index.ts';
import { STAT_NAMES } from '../helpers/names.ts';

beforeEach(() => clearModifiers());

describe('hero base stats (GDD "Heroes")', () => {
  it('every hero starts from 30 max HP, 0 armor, speed 85, pickup radius 48 unless the bonus changes it', () => {
    for (const h of HEROES) {
      expect(getStat(h, 'speed')).toBe(85);
      expect(getStat(h, 'pickup')).toBe(48);
    }
    expect(getStat(heroDef('mercenary'), 'maxHp')).toBe(30);
    expect(getStat(heroDef('mercenary'), 'armor')).toBe(0);
  });

  it('Mercenary: +5% to all damage, no drawback', () => {
    const h = heroDef('mercenary');
    expect(getStat(h, 'damage')).toBeCloseTo(1.05, 10);
    expect(getStat(h, 'range')).toBe(1);
    expect(h.weapon).toBe('pistol');
  });

  it('Brawler: +5 max HP and +2 armor, -20% range', () => {
    const h = heroDef('brawler');
    expect(getStat(h, 'maxHp')).toBe(35);
    expect(getStat(h, 'armor')).toBe(2);
    expect(getStat(h, 'range')).toBeCloseTo(0.8, 10);
    expect(h.weapon).toBe('shotgun');
  });

  it('Sharpshooter: +25% range and +10% crit, -3 max HP', () => {
    const h = heroDef('sharpshooter');
    expect(getStat(h, 'range')).toBeCloseTo(1.25, 10);
    expect(getStat(h, 'crit')).toBeCloseTo(0.1, 10);
    expect(getStat(h, 'maxHp')).toBe(27);
    expect(h.weapon).toBe('rifle');
  });

  it('every hero has a value for every stat', () => {
    for (const h of HEROES) for (const s of STAT_NAMES) expect(Number.isFinite(getStat(h, s))).toBe(true);
  });
});

describe('reading stats through modifiers', () => {
  const merc = heroDef('mercenary');

  it('includes bought items', () => {
    applyItem('bandage', 0);
    applyItem('heart-stone', 1);
    expect(getStat(merc, 'maxHp')).toBe(41);
  });

  it('keeps max HP a whole number of at least 1', () => {
    for (let n = 0; n < 10; n++) applyItem('berserk-mask', n); // -5 max HP each
    expect(getStat(merc, 'maxHp')).toBe(1);
    clearModifiers();
    addModifier({ stat: 'maxHp', op: 'add', value: 0.4, source: 'test' });
    expect(getStat(merc, 'maxHp')).toBe(30);
  });

  it('never lets speed, damage and other stats go below 0', () => {
    for (let n = 0; n < 30; n++) applyItem('iron-plate', n); // -4 speed each
    for (let n = 0; n < 15; n++) applyItem('split-barrel', 100 + n); // -10% damage each
    expect(getStat(merc, 'speed')).toBe(0);
    expect(getStat(merc, 'damage')).toBe(0);
  });

  it('does not clamp the damage-taken multiplier', () => {
    addModifier({ stat: 'damageTaken', op: 'mul', value: 1.5, source: 'contract' });
    expect(getStat(merc, 'damageTaken')).toBe(1.5);
  });

  it('the old test upgrade (U key) can be added and removed', () => {
    addTestUpgrade();
    expect(getStat(merc, 'damage')).toBeCloseTo(1.3, 10);
    expect(getStat(merc, 'attackSpeed')).toBeCloseTo(1.15, 10);
    expect(getStat(merc, 'maxHp')).toBe(35);
    resetTestUpgrades();
    expect(getStat(merc, 'damage')).toBeCloseTo(1.05, 10);
  });
});

describe('heroDef', () => {
  it('finds a hero by key', () => {
    expect(heroDef('brawler').name).toBe('Brawler');
  });
});
