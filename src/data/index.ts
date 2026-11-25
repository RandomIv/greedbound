// Loads the balance data from the JSON files next to this one and gives it types.
// Everything else imports data from here, never the JSON files directly.

import heroesJson from './heroes.json';
import weaponsJson from './weapons.json';
import enemiesJson from './enemies.json';
import layersJson from './layers.json';
import hazardsJson from './hazards.json';
import runJson from './run.json';
import storyJson from './story.json';
import itemsJson from './items.json';
import shopJson from './shop.json';
import contractsJson from './contracts.json';
import shrinesJson from './shrines.json';
import type { ContractDef, EnemyDef, EnemyKind, HeroDef, HeroKey, ItemDef, LayerDef, Stats, WeaponDef, WeaponKey } from '../types.ts';

type HeroEntry = Omit<HeroDef, 'stats'> & { stats: Partial<Stats> };

const BASE_STATS: Stats = heroesJson.base;

export const HEROES: HeroDef[] = (heroesJson.heroes as unknown as HeroEntry[]).map((h) => ({
  ...h,
  stats: { ...BASE_STATS, ...h.stats },
}));

export const WEAPONS: Record<WeaponKey, WeaponDef> = weaponsJson;
export const ENEMIES = enemiesJson as unknown as Record<EnemyKind, EnemyDef>;
export const LAYERS = layersJson as unknown as LayerDef[];
export const HAZARDS = hazardsJson;
export const RUN = runJson;
export const STORY = storyJson;
export const ITEMS = itemsJson.items as unknown as ItemDef[];
export const SHOP = shopJson;
export const CONTRACTS = contractsJson.contracts as unknown as ContractDef[];
export const SHRINES = shrinesJson;

export function itemDef(key: string): ItemDef | undefined {
  return ITEMS.find((i) => i.key === key);
}

export function heroDef(key: HeroKey): HeroDef {
  return HEROES.find((h) => h.key === key) ?? HEROES[0];
}
