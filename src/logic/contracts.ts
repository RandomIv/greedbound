// Wave contracts: what is offered, what a signed one changes, and the reward after the wave.
// Pure: no Phaser.
//
// Things in Sasha's code (enemy count and speed, wave length, hazards, elites) read
// `waveMods`. Hero stats go through modifiers with source 'contract'.

import { CONTRACTS, ITEMS } from '../data/index.ts';
import type { ContractDef, ContractKey } from '../types.ts';
import { addModifier, removeSource } from './modifiers.ts';
import type { RunState } from './run.ts';

export interface WaveMods {
  enemies: number; // x enemy count
  enemySpeed: number; // x enemy speed
  seconds: number; // added to the wave length
  hazards: number; // x hazards
  elites: number; // extra elites this wave
  coins: number; // x coin value
  darkness: boolean;
  noShrines: boolean;
  chestEveryElite: boolean;
}

function freshMods(): WaveMods {
  return { enemies: 1, enemySpeed: 1, seconds: 0, hazards: 1, elites: 0, coins: 1, darkness: false, noShrines: false, chestEveryElite: false };
}

export const waveMods: WaveMods = freshMods();

export function resetWaveMods(): void {
  Object.assign(waveMods, freshMods());
}

export function contractDef(key: ContractKey): ContractDef {
  return CONTRACTS.find((c) => c.key === key)!;
}

/** two different contracts, never the one from the last wave */
export function offerContracts(last: ContractKey | null, rand: () => number): ContractDef[] {
  const pool = CONTRACTS.filter((c) => c.key !== last);
  const a = Math.floor(rand() * pool.length) % pool.length;
  let b = Math.floor(rand() * (pool.length - 1)) % (pool.length - 1);
  if (b >= a) b += 1;
  return [pool[a], pool[b]];
}

/** a random common or uncommon stat item, for the Tax reward */
export function freeUpgrade(rand: () => number): string {
  const list = ITEMS.filter((i) => i.kind === 'item' && (i.rarity === 'common' || i.rarity === 'uncommon'));
  return list[Math.floor(rand() * list.length) % list.length].key;
}

/**
 * Sign a contract before the wave. Returns the money left (Tax takes 20% right away).
 */
export function signContract(run: RunState, key: ContractKey, money: number): number {
  const c = contractDef(key);
  const v = c.values;
  run.contract = key;
  resetWaveMods();
  switch (key) {
    case 'bloodlust':
      waveMods.enemySpeed = v.enemySpeed;
      waveMods.coins = v.coins;
      break;
    case 'darkness':
      waveMods.darkness = true;
      waveMods.coins = v.coins;
      break;
    case 'ironWill':
      addModifier({ stat: 'regen', op: 'mul', value: 0, source: 'contract' });
      addModifier({ stat: 'healOnKill', op: 'mul', value: 0, source: 'contract' });
      break;
    case 'horde':
      waveMods.enemies = v.enemies;
      waveMods.coins = v.coins;
      break;
    case 'glassCannon':
      addModifier({ stat: 'damageTaken', op: 'mul', value: v.damageTaken, source: 'contract' });
      addModifier({ stat: 'damage', op: 'mul', value: v.damage, source: 'contract' });
      break;
    case 'overtime':
      waveMods.seconds = v.seconds;
      break;
    case 'volatile':
      waveMods.hazards = v.hazards;
      waveMods.coins = v.coins;
      break;
    case 'eliteHunt':
      waveMods.elites = v.elites;
      waveMods.chestEveryElite = true;
      break;
    case 'silence':
      waveMods.noShrines = true;
      break;
    case 'tax':
      money = Math.floor(money * (1 - v.tax));
      break;
  }
  return money;
}

/** No contract this wave (declined, or a guardian wave). */
export function noContract(run: RunState): void {
  run.contract = null;
  resetWaveMods();
}

/** The wave was survived: penalties end, rewards for the next shop are set. */
export function finishContract(run: RunState): void {
  const key = run.contract;
  removeSource('contract');
  resetWaveMods();
  if (!key) {
    run.lastContract = null;
    return;
  }
  const v = contractDef(key).values;
  if (key === 'ironWill') run.discount = v.discount;
  if (key === 'horde') run.freeRerolls += v.freeRerolls;
  if (key === 'overtime') run.guaranteedRare = true;
  if (key === 'silence') run.extraOffers = v.offers - 4;
  run.contractsDone += 1;
  run.lastContract = key;
  run.contract = null;
}
