// Runtime copies of the name unions in src/types.ts. `every<U>()` only type-checks when the list
// names every member of the union and nothing else, so if src/types.ts gains, loses or renames
// a name, `npm run typecheck` points here.

import type { ContractKey, GuardianKind, HazardKind, HeroKey, Rarity, RegularKind, ShrineKind, StatName, WeaponKey } from '../../src/types.ts';

function every<U extends string>() {
  return <const L extends readonly U[]>(list: L & ([Exclude<U, L[number]>] extends [never] ? unknown : never)): L => list;
}

export const HERO_KEYS = every<HeroKey>()(['mercenary', 'brawler', 'sharpshooter']);
export const WEAPON_KEYS = every<WeaponKey>()(['pistol', 'shotgun', 'rifle']);
export const REGULAR_KINDS = every<RegularKind>()(['crawler', 'bat', 'spitter', 'brute', 'splitter']);
export const GUARDIAN_KINDS = every<GuardianKind>()(['sentinel', 'warden', 'maw']);
export const HAZARD_KINDS = every<HazardKind>()(['barrels', 'spikes', 'lava']);
export const RARITIES = every<Rarity>()(['common', 'uncommon', 'rare', 'legendary']);
export const SHRINE_KINDS = every<ShrineKind>()(['magnet', 'aegis', 'piercing']);

export const CONTRACT_KEYS = every<ContractKey>()([
  'bloodlust', 'darkness', 'ironWill', 'horde', 'glassCannon',
  'overtime', 'volatile', 'eliteHunt', 'silence', 'tax',
]);

export const STAT_NAMES = every<StatName>()([
  'maxHp', 'regen', 'armor', 'speed', 'damage', 'attackSpeed', 'crit', 'range',
  'pickup', 'projectiles', 'pierce', 'burn', 'luck', 'greed', 'healOnKill', 'damageTaken',
]);

/** Stats that getStat() never lets go below 0 (all but damageTaken; maxHp has its own floor of 1). */
export const NON_NEGATIVE_STATS = STAT_NAMES.filter((s) => s !== 'damageTaken' && s !== 'maxHp');
