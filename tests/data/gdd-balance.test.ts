import { describe, expect, it } from 'vitest';
import { CONTRACTS, ENEMIES, HAZARDS, HEROES, ITEMS, LAYERS, RUN, SHOP, SHRINES, STORY, WEAPONS, itemDef } from '../../src/data/index.ts';
import type { ContractKey } from '../../src/types.ts';

// The balance numbers in src/data/*.json match the tables in GDD.md. When Yulia changes a number,
// the GDD and the JSON have to change together, and this file is where that shows.

describe('GDD "Heroes"', () => {
  it.each([
    ['mercenary', 'pistol', 30, 0, 1, 0, 1.05],
    ['brawler', 'shotgun', 35, 2, 0.8, 0, 1],
    ['sharpshooter', 'rifle', 27, 0, 1.25, 0.1, 1],
  ] as const)('%s: %s, %i max HP, %i armor, range x%f, crit %f, damage x%f', (key, weapon, hp, armor, range, crit, dmg) => {
    const h = HEROES.find((x) => x.key === key)!;
    expect(h.weapon).toBe(weapon);
    expect(h.stats).toMatchObject({ maxHp: hp, armor, range, crit, damage: dmg, speed: 85, pickup: 48 });
  });
});

describe('GDD "Weapons"', () => {
  it.each([
    ['pistol', 8, 1, 480, 190, 1, 15],
    ['shotgun', 4, 5, 720, 105, 1, 30],
    ['rifle', 20, 1, 840, 310, 3, 35],
  ] as const)('%s: %i damage x %i, %i ms, %i px, pierces %i, costs %i', (key, damage, pellets, cooldown, range, pierce, price) => {
    expect(WEAPONS[key]).toMatchObject({ damage, pellets, cooldown, range, pierce });
    expect(itemDef(`w-${key}`)!.price).toBe(price);
  });

  it('the shotgun has a wide spread and the strongest knockback', () => {
    expect(WEAPONS.shotgun.spread).toBeGreaterThan(0);
    expect(WEAPONS.shotgun.knockback).toBeGreaterThan(Math.max(WEAPONS.pistol.knockback, WEAPONS.rifle.knockback));
  });

  it('the rifle round is the fastest', () => {
    expect(WEAPONS.rifle.speed).toBeGreaterThan(Math.max(WEAPONS.pistol.speed, WEAPONS.shotgun.speed));
  });
});

describe('GDD "Enemies"', () => {
  it.each([
    ['crawler', 24, 4, 1, 1],
    ['bat', 8, 3, 3, 1],
    ['spitter', 32, 3, 5, 2],
    ['brute', 80, 6, 7, 4],
    ['splitter', 48, 4, 9, 3],
  ] as const)('%s: %i HP, %i damage, from wave %i, %i coins', (key, hp, damage, firstWave, coins) => {
    expect(ENEMIES[key]).toMatchObject({ hp, damage, firstWave, coins });
  });

  it('bats are fast and fly (spikes and lava do not hurt them)', () => {
    expect(ENEMIES.bat.speed).toBeGreaterThan(Math.max(ENEMIES.crawler.speed, ENEMIES.brute.speed));
    expect(ENEMIES.bat.aboveFloor).toBe(true);
  });

  it('elites: x3 HP, x1.5 size, 10 coins', () => {
    expect(RUN.elite).toMatchObject({ hpMultiplier: 3, scale: 1.5, coins: 10 });
    expect(RUN.elite.knockback).toBeLessThan(1); // harder to push
  });

  it('at most 150 enemies at once, spawning at least 150 px from the hero', () => {
    expect(RUN.maxEnemies).toBe(150);
    expect(RUN.spawnMinDistance).toBe(150);
  });

  it('burning: 3 damage per second for 3 s; the hero is invulnerable for 0.5 s after a hit', () => {
    expect(RUN.burn).toEqual({ damage: 3, tickMs: 1000, durationMs: 3000 });
    expect(RUN.heroInvulnerableMs).toBe(500);
  });
});

describe('GDD "Layers, waves and guardians"', () => {
  it('15 waves on three layers, a guardian every 5th wave', () => {
    expect(RUN.waves).toBe(15);
    expect(RUN.guardianEvery).toBe(5);
    expect(RUN.quietEndSeconds).toBe(2);
  });

  it.each([
    [0, 'The Dirt', 'barrels', 'sentinel', 500, 15, 'Sentinel'],
    [1, 'The Caves', 'spikes', 'warden', 800, 20, 'Warden'],
    [2, 'The Volcano', 'lava', 'maw', 1200, 30, 'Pit Maw'],
  ] as const)('layer %i: %s, %s, guardian %s with %i HP dropping %i coins', (i, name, hazard, guardian, hp, coins, shown) => {
    expect(LAYERS[i]).toMatchObject({ name, hazard, guardian });
    expect(ENEMIES[guardian]).toMatchObject({ hp, coins, guardianName: shown });
  });

  it('only the volcano shows the seal', () => {
    expect(LAYERS.map((l) => l.seal)).toEqual([false, false, true]);
  });

  it('guardian waves: at most 7 small enemies at once', () => {
    expect(RUN.guardianWave.maxEnemies).toBe(7);
  });

  it("the guardians' last words are the GDD quotes", () => {
    const words = (s: string): string => s.replace(/\s+/g, ' ');
    expect(words(STORY.lastWords.sentinel)).toBe('Turn... back. The seal... must hold.');
    expect(words(STORY.lastWords.warden)).toBe('You were warned. The one beside you... is not your friend.');
    expect(words(STORY.lastWords.maw)).toBe('A thousand years I held it shut... and you opened it... for coins.');
  });

  it('30 guide lines in the shop, 10 per layer', () => {
    const lines = STORY.waveLines as Record<string, string[]>;
    expect(Object.values(lines).map((l) => l.length)).toEqual([10, 10, 10]);
    expect(new Set(Object.values(lines).flat()).size).toBe(30);
  });
});

describe('GDD "Wave contracts"', () => {
  const values = (k: ContractKey): Record<string, number> => CONTRACTS.find((c) => c.key === k)!.values;

  it('there are 10 contracts', () => expect(CONTRACTS).toHaveLength(10));

  it.each([
    ['bloodlust', { enemySpeed: 1.3, coins: 2 }],
    ['darkness', { coins: 1.5 }],
    ['ironWill', { discount: 0.25 }],
    ['horde', { enemies: 1.5, coins: 1.3, freeRerolls: 1 }],
    ['glassCannon', { damageTaken: 1.5, damage: 1.3 }],
    ['overtime', { seconds: 15 }],
    ['volatile', { hazards: 2, coins: 1.5 }],
    ['eliteHunt', { elites: 2 }],
    ['silence', { offers: 5 }],
    ['tax', { tax: 0.2 }],
  ] as const)('%s: %j', (key, v) => {
    expect(values(key)).toEqual(v);
  });
});

describe('GDD "Power-up shrines" and "Loot chests"', () => {
  it('a check every 12 s with a 60% chance; 1 shrine at most, 2 from wave 8; never within 71 px of the hero', () => {
    expect(SHRINES).toMatchObject({ checkEveryMs: 12000, chance: 0.6, max: 1, maxLate: 2, lateFromWave: 8, heroGap: 71 });
  });

  it('a shrine glows for 10 s', () => expect(SHRINES.lifeMs).toBe(10000));

  it('Magnet: pickup radius x4 for 5 s, pulls every coin', () => {
    expect(SHRINES.types.magnet).toMatchObject({ ms: 5000, pullAll: true, mods: [{ stat: 'pickup', op: 'mul', value: 4 }] });
  });

  it('Aegis: blocks the next 3 hits, up to 10 s', () => {
    expect(SHRINES.types.aegis).toMatchObject({ ms: 10000, blocks: 3 });
  });

  it('Piercing: 3 more enemies per projectile for 8 s', () => {
    expect(SHRINES.types.piercing).toMatchObject({ ms: 8000, mods: [{ stat: 'pierce', op: 'add', value: 3 }] });
  });

  it('an elite drops a chest 35% of the time; a chest holds 6 coins', () => {
    expect(SHRINES.chest).toMatchObject({ chance: 0.35, coins: 6 });
  });
});

describe('GDD "Layer hazards"', () => {
  it('powder barrel: radius 57 px, 40 to enemies, 15 to the hero, 1.6 s fuse, a second hit sets it off', () => {
    expect(HAZARDS.barrels).toMatchObject({ radius: 57, enemyDamage: 40, heroDamage: 15, fuseMs: 1600, hitsToExplode: 2 });
  });

  it('spike trap: 12 per hit; down 3 s, a click 0.4 s before, up 1 s', () => {
    expect(HAZARDS.spikes).toMatchObject({ damage: 12, downMs: 3000, warnMs: 400, upMs: 1000 });
  });

  it('lava pool: glows 1.5 s, burns 8 s for 10 damage per second, a new one every 5 s', () => {
    const l = HAZARDS.lava;
    expect(l).toMatchObject({ warningMs: 1500, burnMs: 8000, openEveryMs: 5000 });
    expect((l.damagePerTick * 1000) / l.tickMs).toBe(10);
  });
});

describe('GDD "Shop"', () => {
  it('4 offers, 3 weapon slots, prices +10% per wave, weapons sell for 50%', () => {
    expect(SHOP).toMatchObject({ offers: 4, weaponSlots: 3, priceGrowth: 0.1, sellShare: 0.5 });
  });

  it('reroll: 2 coins + 1 per wave, +1 for each extra reroll in the same shop', () => {
    expect(SHOP.reroll).toEqual({ base: 2, perWave: 1, perReroll: 1 });
  });

  it('rarity chances on wave 1 and wave 14', () => {
    expect(SHOP.rarity.wave1).toEqual({ common: 0.85, uncommon: 0.15, rare: 0, legendary: 0 });
    expect(SHOP.rarity.wave14).toEqual({ common: 0.4, uncommon: 0.35, rare: 0.2, legendary: 0.05 });
  });

  it('23 items and 3 weapons', () => {
    expect(ITEMS.filter((i) => i.kind === 'item')).toHaveLength(23);
    expect(ITEMS.filter((i) => i.kind === 'weapon')).toHaveLength(3);
  });

  it.each([
    ['bandage', 'common', [['maxHp', 'add', 3]]],
    ['quick-hands', 'uncommon', [['attackSpeed', 'add', 0.12]]],
    ['drill', 'rare', [['pierce', 'add', 1]]],
    ['twin-fang', 'legendary', [['projectiles', 'add', 1], ['attackSpeed', 'add', 0.15]]],
    ['boots', 'common', [['speed', 'add', 6]]],
    ['herbs', 'common', [['regen', 'add', 0.25]]],
    ['magnet', 'common', [['pickup', 'mul', 1.2]]],
    ['torch-oil', 'uncommon', [['burn', 'add', 0.08]]],
    ['fang', 'uncommon', [['healOnKill', 'add', 0.1]]],
    ['purse', 'uncommon', [['greed', 'add', 0.15]]],
    ['split-barrel', 'rare', [['projectiles', 'add', 1], ['damage', 'add', -0.1]]],
    ['berserk-mask', 'rare', [['damage', 'add', 0.25], ['maxHp', 'add', -5]]],
    ['greed-crown', 'legendary', [['greed', 'add', 0.5], ['luck', 'add', 0.2]]],
    ['dragon-heart', 'legendary', [['maxHp', 'add', 20], ['burn', 'add', 0.15]]],
  ] as const)('%s (%s) does what the GDD says', (key, rarity, mods) => {
    const i = itemDef(key)!;
    expect(i.rarity).toBe(rarity);
    expect(i.mods).toEqual(mods.map(([stat, op, value]) => ({ stat, op, value })));
  });
});
