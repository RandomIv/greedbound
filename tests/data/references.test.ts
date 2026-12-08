import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { CONTRACTS, ENEMIES, HAZARDS, HEROES, ITEMS, LAYERS, RUN, SHRINES, STORY, WEAPONS } from '../../src/data/index.ts';
import { ANIMS } from '../../src/core/anims.ts';
import sheetsJson from '../../src/generated/sheets.json';
import soundsJson from '../../src/generated/sounds.json';
import { GUARDIAN_KINDS, HERO_KEYS, RARITIES, SHRINE_KINDS, WEAPON_KEYS } from '../helpers/names.ts';

// Names in one place that must exist somewhere else: data -> data, data -> sprite sheets and
// animations, sheets -> PNG files, sounds -> WAV files, code -> sounds. A broken name here
// usually fails silently in the game (an invisible sprite, a missing sound).

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const SHEETS = sheetsJson as Record<string, { frameW: number; frameH: number; frames: number }>;
const SOUNDS: string[] = soundsJson;
const ANIM_KEYS = new Set(ANIMS.map((a) => a.key));

/** Width and height from a PNG file's header. */
function pngSize(file: string): { width: number; height: number } {
  const b = readFileSync(file);
  expect(b.subarray(1, 4).toString('latin1'), `${file} is a PNG`).toBe('PNG');
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
}

describe('weapons', () => {
  it.each(HEROES.map((h) => [h.key, h.weapon] as const))('%s starts with %s, which exists', (_h, w) => {
    expect(WEAPONS[w]).toBeDefined();
  });

  it.each(WEAPON_KEYS)('%s can be bought and sold: the shop has a "w-%s" offer for it', (w) => {
    // ShopScene sells a weapon through itemDef(`w-${key}`); without it the weapon cannot be sold
    const offer = ITEMS.find((i) => i.key === `w-${w}`);
    expect(offer?.kind).toBe('weapon');
    expect(offer?.weapon).toBe(w);
  });

  it('every weapon offer points to a real weapon', () => {
    for (const i of ITEMS.filter((x) => x.kind === 'weapon')) expect(WEAPONS[i.weapon!], i.key).toBeDefined();
  });
});

describe('shop', () => {
  it.each(RARITIES)('there is at least one %s offer (the roll for that rarity has something to give)', (r) => {
    expect(ITEMS.some((i) => i.rarity === r)).toBe(true);
  });

  it('the Tax contract has items to give (common or uncommon stat items)', () => {
    expect(ITEMS.filter((i) => i.kind === 'item' && (i.rarity === 'common' || i.rarity === 'uncommon')).length).toBeGreaterThan(0);
  });
});

describe('contracts', () => {
  // the numbers src/logic/contracts.ts reads from `values` for each contract
  const NEEDS: Record<string, string[]> = {
    bloodlust: ['enemySpeed', 'coins'], darkness: ['coins'], ironWill: ['discount'], horde: ['enemies', 'coins', 'freeRerolls'],
    glassCannon: ['damageTaken', 'damage'], overtime: ['seconds'], volatile: ['hazards', 'coins'], eliteHunt: ['elites'],
    silence: ['offers'], tax: ['tax'],
  };

  it.each(CONTRACTS.map((c) => [c.key, c.values] as const))('%s has every value the code reads', (key, values) => {
    expect(Object.keys(values).sort()).toEqual([...NEEDS[key]].sort());
  });
});

describe('layers', () => {
  it('there is one layer per guardian wave (15 waves, a guardian every 5)', () => {
    expect(LAYERS.length * RUN.guardianEvery).toBe(RUN.waves);
  });

  it.each(LAYERS.map((l) => [l.name, l] as const))('%s: its guardian and hazard exist', (_n, l) => {
    expect(ENEMIES[l.guardian].guardianName).toBeDefined();
    expect(Object.keys(HAZARDS)).toContain(l.hazard);
  });

  it('each layer has its own guardian and hazard', () => {
    expect(new Set(LAYERS.map((l) => l.guardian)).size).toBe(LAYERS.length);
    expect(new Set(LAYERS.map((l) => l.hazard)).size).toBe(LAYERS.length);
  });

  it.each(LAYERS.map((l) => [l.name, l] as const))('%s: decoration and carving frames exist in their sheets', (_n, l) => {
    expect(SHEETS[l.floor].frames).toBe(l.floorWeights.length + 1); // tiles 0..2 by weight, the last tile takes the rest
    expect(l.decoFrames).toBeLessThanOrEqual(SHEETS[l.deco].frames);
    for (const f of l.flatDeco) expect(f).toBeLessThan(l.decoFrames);
    expect(l.carving).toBeLessThan(SHEETS.carvings.frames);
  });
});

describe('sprite sheets', () => {
  const used: Array<[string, string]> = [
    ...HEROES.map((h): [string, string] => [`hero ${h.key}`, h.sheet]),
    ...Object.entries(ENEMIES).map(([k, e]): [string, string] => [`enemy ${k}`, e.sheet]),
    ...Object.entries(WEAPONS).map(([k, w]): [string, string] => [`weapon ${k}`, w.sprite]),
    ...LAYERS.flatMap((l): Array<[string, string]> => [[`${l.name} floor`, l.floor], [`${l.name} decoration`, l.deco]]),
    ...['carvings', 'seal', 'shrines', 'buffs', 'chest', 'guide', 'coin', 'shadow', 'barrel', 'explosion', 'spikes', 'lava']
      .map((s): [string, string] => [s, s]),
  ];

  it.each(used)('%s uses sheet "%s", which is built', (_who, sheet) => {
    expect(SHEETS[sheet]).toBeDefined();
  });

  it.each(Object.entries(SHEETS))('%s.png exists and is one strip of its frames', (name, s) => {
    const file = join(ROOT, 'public', 'assets', `${name}.png`);
    expect(existsSync(file)).toBe(true);
    expect(pngSize(file)).toEqual({ width: s.frameW * s.frames, height: s.frameH });
  });

  it.each(Object.entries(ENEMIES))('%s: frame size matches its sheet, and the hit box and feet fit in the frame', (_k, e) => {
    expect(SHEETS[e.sheet].frameW).toBe(e.frame);
    expect(SHEETS[e.sheet].frameH).toBe(e.frame);
    const [w, h, x, y] = e.body;
    expect(x + w).toBeLessThanOrEqual(e.frame);
    expect(y + h).toBeLessThanOrEqual(e.frame);
    expect(e.feet).toBeLessThan(e.frame);
  });

  it.each(SHRINE_KINDS)('%s shrine: its buff icon and its two sheet frames exist', (k) => {
    expect(SHRINES.types[k].frame).toBeLessThan(SHEETS.buffs.frames);
    expect(SHEETS.shrines.frames).toBeGreaterThanOrEqual(2 * SHRINE_KINDS.length);
  });
});

describe('animations', () => {
  const stages = new Set<number>([
    ...[...STORY.intro.pages, ...STORY.outro.pages]
      .map((p) => (p as { guideStage?: number }).guideStage)
      .filter((s): s is number => s !== undefined),
    ...Object.values(STORY.afterGuardian).map((a) => a.guideStage),
    0, 1, 2, // the shop shows guide-<layer>
  ]);
  const used: Array<[string, string]> = [
    ...HEROES.flatMap((h): Array<[string, string]> => [[`hero ${h.key}`, `${h.sheet}-idle`], [`hero ${h.key}`, `${h.sheet}-walk`]]),
    ...Object.entries(ENEMIES).map(([k, e]): [string, string] => [`enemy ${k}`, e.anim]),
    ...Object.entries(WEAPONS).map(([k, w]): [string, string] => [`weapon ${k}`, w.anim]),
    ...SHRINE_KINDS.map((k): [string, string] => [`shrine ${k}`, `shrine-${k}`]),
    ...[...stages].map((s): [string, string] => [`guide stage ${s}`, `guide-${s}`]),
  ];

  it.each(used)('%s plays "%s", which exists', (_who, key) => {
    expect(ANIM_KEYS.has(key)).toBe(true);
  });

  it.each(ANIMS.map((a) => [a.key, a] as const))('%s only uses frames its sheet has', (_k, a) => {
    const sheet = SHEETS[a.sheet];
    expect(sheet).toBeDefined();
    for (const f of a.frames ?? [a.start, a.end]) expect(f).toBeLessThan(sheet.frames);
    expect(a.start).toBeLessThanOrEqual(a.end);
  });

  it.each(Object.entries(ENEMIES))('%s animates on its own sheet', (_k, e) => {
    expect(ANIMS.find((a) => a.key === e.anim)?.sheet).toBe(e.sheet);
  });
});

describe('story', () => {
  it('has an intro line for every hero', () => {
    for (const h of HERO_KEYS) expect(STORY.intro.heroLines[h]).toBeTruthy();
  });

  it('has guide lines for every layer', () => {
    for (let i = 0; i < LAYERS.length; i++) expect((STORY.waveLines as Record<string, string[]>)[String(i)]?.length).toBeGreaterThan(0);
  });

  it('has a line before every guardian wave and after every fall', () => {
    for (let w = RUN.guardianEvery; w <= RUN.waves; w += RUN.guardianEvery) {
      expect((STORY.beforeGuardian as Record<string, string>)[String(w)], `before wave ${w}`).toBeTruthy();
      if (w < RUN.waves) expect((STORY.afterGuardian as Record<string, unknown>)[String(w)], `after wave ${w}`).toBeTruthy();
    }
  });

  it('has last words for every guardian', () => {
    for (const g of GUARDIAN_KINDS) expect(STORY.lastWords[g]).toBeTruthy();
  });
});

describe('sounds', () => {
  it.each(SOUNDS)('%s.wav exists', (key) => {
    const file = join(ROOT, 'public', 'assets', 'audio', `${key}.wav`);
    expect(existsSync(file)).toBe(true);
    expect(readFileSync(file).subarray(0, 4).toString('latin1')).toBe('RIFF');
  });

  it.each(Object.entries(WEAPONS))('%s has a shot sound', (_k, w) => {
    expect(SOUNDS).toContain(`shot-${w.sprite}`);
  });

  it('every sound and loop the code plays by name was built (sfx() skips unknown names silently)', () => {
    const files = readdirSync(join(ROOT, 'src'), { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts'));
    const asked = new Map<string, string>();
    for (const f of files) {
      const code = readFileSync(join(ROOT, 'src', f), 'utf8');
      for (const m of code.matchAll(/\b(?:sfx|playMusic)\(\s*[^,()]+,\s*'([^']+)'/g)) asked.set(m[1], f);
      for (const m of code.matchAll(/'((?:amb|music)-[a-z-]+)'/g)) asked.set(m[1], f);
    }
    expect(asked.size).toBeGreaterThan(20);
    const missing = [...asked].filter(([key]) => !SOUNDS.includes(key)).map(([key, f]) => `${key} (in src/${f})`);
    expect(missing).toEqual([]);
  });
});
