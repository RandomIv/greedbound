import { describe, expect, it, vi } from 'vitest';

// The arsenal only builds Weapons objects here, which never touch Phaser until they fire.
vi.mock('phaser', () => ({ default: {} }));

import { Arsenal } from '../../src/systems/Arsenal.ts';
import { SHOP } from '../../src/data/index.ts';
import type { GameScene } from '../../src/scenes/GameScene.ts';

const scene = {} as GameScene;

describe("the hero's weapons", () => {
  it('start with the weapons of the run', () => {
    const a = new Arsenal(scene, ['shotgun']);
    expect(a.keys).toEqual(['shotgun']);
    expect(a.list).toHaveLength(1);
  });

  it('hold up to 3 weapons, copies of the same weapon included', () => {
    const a = new Arsenal(scene, ['pistol']);
    expect(a.add('pistol')).toBe(true);
    expect(a.add('rifle')).toBe(true);
    expect(a.keys).toEqual(['pistol', 'pistol', 'rifle']);
    expect(a.full).toBe(true);
  });

  it('refuse a 4th weapon', () => {
    const a = new Arsenal(scene, ['pistol', 'shotgun', 'rifle']);
    expect(a.list).toHaveLength(SHOP.weaponSlots);
    expect(a.add('rifle')).toBe(false);
    expect(a.list).toHaveLength(3);
  });

  it('a save with too many weapons is cut down to 3', () => {
    const a = new Arsenal(scene, ['pistol', 'pistol', 'pistol', 'pistol', 'pistol', 'pistol']);
    expect(a.list).toHaveLength(3);
  });

  it('selling removes the right weapon', () => {
    const a = new Arsenal(scene, ['pistol', 'shotgun', 'rifle']);
    expect(a.removeAt(1)).toBe(true);
    expect(a.keys).toEqual(['pistol', 'rifle']);
    expect(a.full).toBe(false);
  });

  it('the hero always keeps at least one weapon', () => {
    const a = new Arsenal(scene, ['rifle']);
    expect(a.removeAt(0)).toBe(false);
    expect(a.keys).toEqual(['rifle']);
  });

  it('ignores a slot that does not exist', () => {
    const a = new Arsenal(scene, ['pistol', 'rifle']);
    expect(a.removeAt(-1)).toBe(false);
    expect(a.removeAt(2)).toBe(false);
    expect(a.keys).toEqual(['pistol', 'rifle']);
  });
});
