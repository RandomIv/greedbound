import { beforeEach, describe, expect, it } from 'vitest';
import {
  addModifier, allModifiers, applyModifiers, clearModifiers, hasSource,
  removeSource, removeSourcePrefix, resetTimer, tickModifiers,
} from '../../src/logic/modifiers.ts';

// stat = (base + all adds) * all muls

beforeEach(() => clearModifiers());

describe('stacking', () => {
  it('leaves the base value alone with no modifiers', () => {
    expect(applyModifiers(30, 'maxHp')).toBe(30);
  });

  it('adds every add modifier to the base', () => {
    addModifier({ stat: 'maxHp', op: 'add', value: 3, source: 'item:bandage:0' });
    addModifier({ stat: 'maxHp', op: 'add', value: 3, source: 'item:bandage:1' });
    addModifier({ stat: 'maxHp', op: 'add', value: -5, source: 'item:berserk-mask:2' });
    expect(applyModifiers(30, 'maxHp')).toBe(31);
  });

  it('multiplies by every mul modifier', () => {
    addModifier({ stat: 'pickup', op: 'mul', value: 1.2, source: 'item:magnet:0' });
    addModifier({ stat: 'pickup', op: 'mul', value: 4, source: 'shrine:magnet' });
    expect(applyModifiers(48, 'pickup')).toBeCloseTo(48 * 1.2 * 4, 10);
  });

  it('adds first, then multiplies, whatever order they were added in', () => {
    addModifier({ stat: 'damage', op: 'mul', value: 1.3, source: 'contract' });
    addModifier({ stat: 'damage', op: 'add', value: 0.25, source: 'item:berserk-mask:0' });
    expect(applyModifiers(1, 'damage')).toBeCloseTo((1 + 0.25) * 1.3, 10);
  });

  it('only touches the stat it names', () => {
    addModifier({ stat: 'armor', op: 'add', value: 3, source: 'item:iron-plate:0' });
    expect(applyModifiers(85, 'speed')).toBe(85);
  });

  it('a x0 modifier switches a stat off (Iron Will)', () => {
    addModifier({ stat: 'regen', op: 'add', value: 0.25, source: 'item:herbs:0' });
    addModifier({ stat: 'regen', op: 'mul', value: 0, source: 'contract' });
    expect(applyModifiers(0, 'regen')).toBe(0);
  });
});

describe('sources', () => {
  beforeEach(() => {
    addModifier({ stat: 'pierce', op: 'add', value: 3, source: 'shrine:piercing' });
    addModifier({ stat: 'pickup', op: 'mul', value: 4, source: 'shrine:magnet' });
    addModifier({ stat: 'damage', op: 'mul', value: 1.3, source: 'contract' });
    addModifier({ stat: 'damageTaken', op: 'mul', value: 1.5, source: 'contract' });
    addModifier({ stat: 'pierce', op: 'add', value: 1, source: 'item:drill:0' });
  });

  it('removeSource drops every modifier from that source and nothing else', () => {
    removeSource('contract');
    expect(hasSource('contract')).toBe(false);
    expect(allModifiers()).toHaveLength(3);
    expect(applyModifiers(1, 'pierce')).toBe(5);
  });

  it('removeSourcePrefix drops a whole group (all shrine buffs)', () => {
    removeSourcePrefix('shrine:');
    expect(allModifiers().map((m) => m.source)).toEqual(['contract', 'contract', 'item:drill:0']);
  });

  it('hasSource tells whether a source is active', () => {
    expect(hasSource('shrine:magnet')).toBe(true);
    expect(hasSource('shrine:aegis')).toBe(false);
  });

  it('clearModifiers removes everything (a new run)', () => {
    clearModifiers();
    expect(allModifiers()).toEqual([]);
  });
});

describe('timed modifiers (shrine buffs)', () => {
  it('drop off when their time is up and report which sources ended, once each', () => {
    addModifier({ stat: 'pickup', op: 'mul', value: 4, source: 'shrine:magnet', until: 5000 });
    addModifier({ stat: 'pickup', op: 'add', value: 1000, source: 'shrine:magnet', until: 5000 });
    addModifier({ stat: 'pierce', op: 'add', value: 3, source: 'shrine:piercing', until: 8000 });
    addModifier({ stat: 'maxHp', op: 'add', value: 3, source: 'item:bandage:0' });

    expect(tickModifiers(4999)).toEqual([]);
    expect(tickModifiers(5000)).toEqual(['shrine:magnet']);
    expect(hasSource('shrine:magnet')).toBe(false);
    expect(hasSource('shrine:piercing')).toBe(true);
    expect(tickModifiers(9000)).toEqual(['shrine:piercing']);
    expect(allModifiers().map((m) => m.source)).toEqual(['item:bandage:0']);
  });

  it('modifiers with no timer never run out', () => {
    addModifier({ stat: 'speed', op: 'add', value: 6, source: 'item:boots:0' });
    expect(tickModifiers(Number.MAX_SAFE_INTEGER)).toEqual([]);
    expect(allModifiers()).toHaveLength(1);
  });

  it('resetTimer gives the same buff a fresh timer (taking the same shrine again)', () => {
    addModifier({ stat: 'pierce', op: 'add', value: 3, source: 'shrine:piercing', until: 8000 });
    resetTimer('shrine:piercing', 15000);
    expect(tickModifiers(10000)).toEqual([]);
    expect(tickModifiers(15000)).toEqual(['shrine:piercing']);
  });
});
