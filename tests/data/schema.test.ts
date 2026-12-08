import { describe, expect, it } from 'vitest';
import heroesJson from '../../src/data/heroes.json';
import weaponsJson from '../../src/data/weapons.json';
import enemiesJson from '../../src/data/enemies.json';
import layersJson from '../../src/data/layers.json';
import hazardsJson from '../../src/data/hazards.json';
import runJson from '../../src/data/run.json';
import storyJson from '../../src/data/story.json';
import itemsJson from '../../src/data/items.json';
import shopJson from '../../src/data/shop.json';
import contractsJson from '../../src/data/contracts.json';
import shrinesJson from '../../src/data/shrines.json';
import sheetsJson from '../../src/generated/sheets.json';
import soundsJson from '../../src/generated/sounds.json';
import { validate } from '../helpers/schema.ts';
import type { Rule } from '../helpers/schema.ts';
import {
  CONTRACT_KEYS, GUARDIAN_KINDS, HAZARD_KINDS, HERO_KEYS, RARITIES, REGULAR_KINDS, SHRINE_KINDS, STAT_NAMES, WEAPON_KEYS,
} from '../helpers/names.ts';

// Every entry in src/data/*.json has the fields the code reads, with the right types and sane ranges.
// The shapes follow the interfaces in src/types.ts.

const text: Rule = { type: 'string', nonEmpty: true };
const num: Rule = { type: 'number' };
const pos: Rule = { type: 'number', above: 0 };
const nonNeg: Rule = { type: 'number', min: 0 };
const posInt: Rule = { type: 'number', int: true, above: 0 };
const nonNegInt: Rule = { type: 'number', int: true, min: 0 };
const chance: Rule = { type: 'number', min: 0, max: 1 };
const bool: Rule = { type: 'boolean' };
const opt = (r: Rule): Rule => ({ ...r, optional: true });
const oneOf = (list: readonly string[]): Rule => ({ type: 'string', oneOf: list });
const obj = (fields: Record<string, Rule>): Rule => ({ type: 'object', fields });

const MOD: Rule = obj({ stat: oneOf(STAT_NAMES), op: oneOf(['add', 'mul']), value: num });
const STATS_ALL: Rule = obj(Object.fromEntries(STAT_NAMES.map((s) => [s, num])));
const STATS_SOME: Rule = obj(Object.fromEntries(STAT_NAMES.map((s) => [s, opt(num)])));

const WEAPON: Rule = obj({
  name: text, damage: pos, cooldown: posInt, range: pos, speed: pos, pierce: posInt, pellets: posInt,
  spread: nonNeg, knockback: nonNeg, sprite: text, anim: text, rotate: bool,
});

const HERO: Rule = obj({
  key: oneOf(HERO_KEYS), name: text, sheet: text, weapon: oneOf(WEAPON_KEYS),
  muzzle: { type: 'array', length: 2, items: num }, bonus: text, drawback: text, stats: STATS_SOME,
});

const ENEMY: Rule = obj({
  hp: posInt, damage: nonNeg, speed: nonNeg, sheet: text, anim: text, frame: posInt, feet: nonNegInt,
  body: { type: 'array', length: 4, items: nonNegInt }, aimY: nonNeg, coins: nonNegInt,
  shadow: { type: 'nullable', inner: { type: 'array', length: 3, items: pos } },
  firstWave: opt(posInt), weight: opt(pos), guardianName: opt(text), aboveFloor: opt(bool),
});

const LAYER: Rule = obj({
  name: text, floor: text, floorWeights: { type: 'array', length: 3, items: chance }, deco: text, decoFrames: posInt,
  flatDeco: { type: 'array', items: nonNegInt }, carving: nonNegInt, guardian: oneOf(GUARDIAN_KINDS),
  hazard: oneOf(HAZARD_KINDS), seal: bool,
});

const ITEM: Rule = obj({
  key: { type: 'string', pattern: /^[a-z0-9]+(-[a-z0-9]+)*$/ }, kind: oneOf(['weapon', 'item']), weapon: opt(oneOf(WEAPON_KEYS)),
  name: text, rarity: oneOf(RARITIES), price: posInt, desc: text,
  mods: opt({ type: 'array', minLength: 1, items: MOD }),
});

const CONTRACT: Rule = obj({
  key: oneOf(CONTRACT_KEYS), name: text, penalty: text, reward: text, values: { type: 'record', values: pos },
});

const SHRINES: Rule = obj({
  checkEveryMs: posInt, chance, lifeMs: posInt, max: posInt, maxLate: posInt, lateFromWave: posInt, heroGap: pos, touch: pos,
  types: {
    type: 'record', keys: SHRINE_KINDS,
    values: obj({
      name: text, frame: nonNegInt, ms: posInt, color: { type: 'string', pattern: /^0x[0-9a-f]{6}$/i },
      mods: { type: 'array', items: MOD }, pullAll: opt(bool), blocks: opt(posInt),
    }),
  },
  chest: obj({ chance, coins: nonNegInt, openMs: posInt }),
});

const HAZARDS: Rule = obj({
  barrels: obj({ radius: pos, heroDamage: nonNeg, enemyDamage: nonNeg, hitsToExplode: posInt, fuseMs: posInt, chainDelayMs: nonNegInt, minGap: pos, heroGap: pos }),
  spikes: obj({ damage: pos, groups: posInt, downMs: posInt, warnMs: posInt, upMs: posInt, firstDelayMs: nonNegInt, staggerMs: nonNegInt }),
  lava: obj({ damagePerTick: pos, tickMs: posInt, rx: pos, ry: pos, warningMs: posInt, burnMs: posInt, firstOpenMs: nonNegInt, openEveryMs: posInt, nearHeroChance: chance }),
});

const RUN: Rule = obj({
  waves: posInt, guardianEvery: posInt, maxEnemies: posInt, spawnMinDistance: pos, quietEndSeconds: nonNeg,
  heroInvulnerableMs: posInt, decorations: nonNegInt,
  guardianWave: obj({ maxEnemies: posInt, spawnEveryMs: posInt, firstSpawnMs: nonNegInt }),
  elite: obj({ hpMultiplier: pos, scale: pos, coins: nonNegInt, knockback: nonNeg }),
  burn: obj({ damage: pos, tickMs: posInt, durationMs: posInt }),
});

const CHANCES: Rule = { type: 'record', keys: RARITIES, values: chance };
const SHOP: Rule = obj({
  offers: posInt, weaponSlots: posInt, priceGrowth: nonNeg, sellShare: chance,
  reroll: obj({ base: nonNegInt, perWave: nonNegInt, perReroll: nonNegInt }),
  rarity: obj({ wave1: CHANCES, wave14: CHANCES }),
  colors: { type: 'record', keys: RARITIES, values: { type: 'string', pattern: /^#[0-9a-f]{6}$/i } },
});

const PAGE: Rule = obj({ speaker: oneOf(['narrator', 'guide']), guideStage: opt({ type: 'number', int: true, min: 0, max: 2 }), text });
const PAGES: Rule = { type: 'array', minLength: 1, items: PAGE };
const STORY: Rule = obj({
  intro: obj({ pages: PAGES, heroLines: { type: 'record', keys: HERO_KEYS, values: text } }),
  waveLines: { type: 'record', keys: ['0', '1', '2'], values: { type: 'array', minLength: 1, items: text } },
  beforeGuardian: { type: 'record', keys: ['5', '10', '15'], values: text },
  lastWords: { type: 'record', keys: GUARDIAN_KINDS, values: text },
  afterGuardian: { type: 'record', keys: ['5', '10'], values: obj({ guideStage: { type: 'number', int: true, min: 0, max: 2 }, text }) },
  outro: obj({ pages: PAGES }),
  death: { type: 'array', minLength: 1, items: text },
});

const SHEET: Rule = obj({ frameW: posInt, frameH: posInt, frames: posInt });

const ok = (value: unknown, rule: Rule, path: string): void => expect(validate(value, rule, path)).toEqual([]);

describe('the checker itself catches broken data', () => {
  const good = itemsJson.items.find((i) => i.key === 'bandage')!;

  it('passes a good entry', () => ok(good, ITEM, 'bandage'));

  it.each([
    ['a missing field', { ...good, price: undefined }, 'bandage.price: missing'],
    ['a wrong type', { ...good, price: '10' }, 'bandage.price: expected a finite number'],
    ['a number out of range', { ...good, price: -5 }, 'bandage.price: expected a number > 0'],
    ['an unknown rarity', { ...good, rarity: 'epic' }, 'bandage.rarity: expected one of common, uncommon, rare, legendary'],
    ['a typo in a stat name', { ...good, mods: [{ stat: 'maxHP', op: 'add', value: 3 }] }, 'bandage.mods[0].stat: expected one of'],
    ['a misspelled field', { ...good, desc: undefined, descr: '+3 max HP' }, 'bandage.descr: unknown field'],
  ])('reports %s', (_what, broken, problem) => {
    const json = JSON.parse(JSON.stringify(broken)) as unknown; // drops undefined fields like a real JSON file
    expect(validate(json, ITEM, 'bandage').join('\n')).toContain(problem);
  });
});

describe('heroes.json', () => {
  it('base stats name every stat', () => ok(heroesJson.base, STATS_ALL, 'base'));
  it.each(heroesJson.heroes.map((h) => [h.key, h] as const))('%s', (key, h) => ok(h, HERO, `heroes.${key}`));
  it('has each hero exactly once', () => expect(heroesJson.heroes.map((h) => h.key).sort()).toEqual([...HERO_KEYS].sort()));
});

describe('weapons.json', () => {
  it.each(Object.entries(weaponsJson))('%s', (key, w) => ok(w, WEAPON, `weapons.${key}`));
  it('has each weapon exactly once', () => expect(Object.keys(weaponsJson).sort()).toEqual([...WEAPON_KEYS].sort()));
});

describe('enemies.json', () => {
  it.each(Object.entries(enemiesJson))('%s', (key, e) => ok(e, ENEMY, `enemies.${key}`));

  it('has every regular enemy and guardian', () => {
    expect(Object.keys(enemiesJson).sort()).toEqual([...REGULAR_KINDS, ...GUARDIAN_KINDS].sort());
  });

  it.each(REGULAR_KINDS)('%s (regular) has a first wave and a spawn weight, and no guardian name', (k) => {
    const e: { firstWave?: number; weight?: number; guardianName?: string } = enemiesJson[k];
    expect(e.firstWave).toBeDefined();
    expect(e.weight).toBeDefined();
    expect(e.guardianName).toBeUndefined();
  });

  it.each(GUARDIAN_KINDS)('%s (guardian) has a name for the health bar and no spawn settings', (k) => {
    const e: { firstWave?: number; weight?: number; guardianName?: string } = enemiesJson[k];
    expect(e.guardianName).toBeDefined();
    expect(e.firstWave).toBeUndefined();
    expect(e.weight).toBeUndefined();
  });
});

describe('layers.json', () => {
  it.each(layersJson.map((l) => [l.name, l] as const))('%s', (name, l) => ok(l, LAYER, `layers.${name}`));

  it.each(layersJson.map((l) => [l.name, l.floorWeights] as const))('%s floor tile chances go up in order', (_n, w) => {
    expect(w[0]).toBeLessThanOrEqual(w[1]);
    expect(w[1]).toBeLessThanOrEqual(w[2]);
  });
});

describe('items.json', () => {
  it.each(itemsJson.items.map((i) => [i.key, i] as const))('%s', (key, i) => ok(i, ITEM, `items.${key}`));

  it('every key is unique', () => {
    const keys = itemsJson.items.map((i) => i.key);
    expect(keys.length).toBe(new Set(keys).size);
  });

  it('weapons name a weapon and have no stat mods; stat items have mods and no weapon', () => {
    for (const i of itemsJson.items as Array<{ key: string; kind: string; weapon?: string; mods?: unknown[] }>) {
      if (i.kind === 'weapon') {
        expect(i.weapon, i.key).toBeDefined();
        expect(i.mods, i.key).toBeUndefined();
      } else {
        expect(i.weapon, i.key).toBeUndefined();
        expect(i.mods?.length, i.key).toBeGreaterThan(0);
      }
    }
  });
});

describe('contracts.json', () => {
  it.each(contractsJson.contracts.map((c) => [c.key, c] as const))('%s', (key, c) => ok(c, CONTRACT, `contracts.${key}`));
  it('has each contract exactly once', () => {
    expect(contractsJson.contracts.map((c) => c.key).sort()).toEqual([...CONTRACT_KEYS].sort());
  });
});

describe('the other data files', () => {
  it('shrines.json', () => ok(shrinesJson, SHRINES, 'shrines'));
  it('hazards.json', () => ok(hazardsJson, HAZARDS, 'hazards'));
  it('run.json', () => ok(runJson, RUN, 'run'));
  it('shop.json', () => ok(shopJson, SHOP, 'shop'));
  it('story.json', () => ok(storyJson, STORY, 'story'));

  it('shop rarity chances add up to 100% on wave 1 and wave 14', () => {
    for (const ch of [shopJson.rarity.wave1, shopJson.rarity.wave14]) {
      expect(RARITIES.reduce((s, r) => s + ch[r], 0)).toBeCloseTo(1, 10);
    }
  });

  it('story pages spoken by the guide say which guide picture to show', () => {
    for (const p of [...storyJson.intro.pages, ...storyJson.outro.pages] as Array<{ speaker: string; guideStage?: number }>) {
      if (p.speaker === 'guide') expect(p.guideStage).toBeDefined();
    }
  });
});

describe('generated asset lists', () => {
  it.each(Object.entries(sheetsJson))('sheets.json: %s', (name, s) => ok(s, SHEET, `sheets.${name}`));

  it('sounds.json lists each sound once', () => {
    ok(soundsJson, { type: 'array', minLength: 1, items: { type: 'string', pattern: /^[a-z]+(-[a-z]+)*$/ } }, 'sounds');
    expect(soundsJson.length).toBe(new Set(soundsJson).size);
  });
});
