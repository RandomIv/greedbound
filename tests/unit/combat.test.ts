import { describe, expect, it } from 'vitest';
import { damageTaken, insideEllipse, insideLane } from '../../src/logic/combat.ts';

describe('damage the hero takes', () => {
  it('armor takes a flat amount off each hit', () => {
    expect(damageTaken(10, 0)).toBe(10);
    expect(damageTaken(10, 2)).toBe(8);
  });

  it('a hit always does at least 1 damage', () => {
    expect(damageTaken(4, 2)).toBe(2);
    expect(damageTaken(4, 4)).toBe(1);
    expect(damageTaken(4, 50)).toBe(1);
    expect(damageTaken(0, 0)).toBe(1);
  });

  it('rounds to whole hit points (Glass Cannon makes 4 x 1.5 = 6, scaled damage can be fractional)', () => {
    expect(damageTaken(4 * 1.5, 0)).toBe(6);
    expect(damageTaken(5.4, 1)).toBe(4);
    expect(damageTaken(5.5, 0)).toBe(6);
  });
});

describe('ellipse hit area (slams, lava pools)', () => {
  it('contains its centre and its edge', () => {
    expect(insideEllipse(100, 100, 100, 100, 22, 15)).toBe(true);
    expect(insideEllipse(122, 100, 100, 100, 22, 15)).toBe(true);
    expect(insideEllipse(100, 115, 100, 100, 22, 15)).toBe(true);
  });

  it('is squashed: a point 20 px away is inside sideways but outside up and down', () => {
    expect(insideEllipse(120, 100, 100, 100, 22, 15)).toBe(true);
    expect(insideEllipse(100, 120, 100, 100, 22, 15)).toBe(false);
  });

  it('does not contain points beyond the corner of its box', () => {
    expect(insideEllipse(121, 114, 100, 100, 22, 15)).toBe(false);
  });
});

describe('lane hit area (Pit Maw bite)', () => {
  const right = 0;
  const down = Math.PI / 2;

  it('covers points along the lane within its half width', () => {
    expect(insideLane(150, 105, 100, 100, right, 140, 15)).toBe(true);
    expect(insideLane(150, 120, 100, 100, right, 140, 15)).toBe(false);
  });

  it('starts at the origin and ends after its length', () => {
    expect(insideLane(99, 100, 100, 100, right, 140, 15)).toBe(false);
    expect(insideLane(239, 100, 100, 100, right, 140, 15)).toBe(true);
    expect(insideLane(241, 100, 100, 100, right, 140, 15)).toBe(false);
  });

  it('follows the lane direction', () => {
    expect(insideLane(100, 200, 100, 100, down, 140, 15)).toBe(true);
    expect(insideLane(200, 100, 100, 100, down, 140, 15)).toBe(false);
  });
});
