// Everything about the current run that is not in the game scene: build, shop state,
// contract state. Saved at the start of every shop (save.ts). Pure: no Phaser.

import type { ContractKey, HeroKey, WeaponKey } from '../types.ts';

export interface Offer {
  key: string; // item key from items.json
  price: number; // already with wave growth and discount
}

export interface RunState {
  hero: HeroKey;
  weapons: WeaponKey[];
  items: string[]; // every item bought or found, in order (the same item can be there twice)
  earned: number; // all coins picked up this run
  contractsDone: number;
  contract: ContractKey | null; // signed for the current wave
  lastContract: ContractKey | null; // can not be offered again right away
  usedLines: string[]; // guide lines already said this run
  coinCarry: number; // part of a coin left over from x1.5 and x1.3
  // shop
  offers: Offer[];
  locked: boolean[];
  rerolls: number; // in this shop
  // contract rewards for the next shop
  discount: number;
  freeRerolls: number;
  extraOffers: number;
  guaranteedRare: boolean;
}

export function newRun(hero: HeroKey, weapon: WeaponKey): RunState {
  return {
    hero,
    weapons: [weapon],
    items: [],
    earned: 0,
    contractsDone: 0,
    contract: null,
    lastContract: null,
    usedLines: [],
    coinCarry: 0,
    offers: [],
    locked: [],
    rerolls: 0,
    discount: 0,
    freeRerolls: 0,
    extraOffers: 0,
    guaranteedRare: false,
  };
}

/** The run in progress. GameScene sets it at the start (or loads it from the save). */
export let run: RunState = newRun('mercenary', 'pistol');

export function setRun(r: RunState): void {
  run = r;
}
