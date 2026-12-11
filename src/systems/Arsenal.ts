import { SHOP, WEAPONS } from '../data/index.ts';
import type { WeaponKey } from '../types.ts';
import { Weapons } from './Weapons.ts';
import type { Enemy } from './Enemies.ts';
import type { Shot } from './Projectiles.ts';
import type { GameScene } from '../scenes/GameScene.ts';

/** All the hero's guns (up to 3, see weaponSlots in shop.json). Each one is a Weapons and fires on its own cooldown. */
export class Arsenal {
  list: Weapons[] = [];
  keys: WeaponKey[] = [];
  private readonly game: GameScene;

  constructor(game: GameScene, keys: WeaponKey[]) {
    this.game = game;
    for (const k of keys) this.add(k);
  }

  get full(): boolean {
    return this.list.length >= SHOP.weaponSlots;
  }

  add(key: WeaponKey): boolean {
    if (this.full) return false;
    this.list.push(new Weapons(this.game, WEAPONS[key]));
    this.keys.push(key);
    return true;
  }

  /** sell one, the hero always keeps at least one gun */
  removeAt(i: number): boolean {
    if (this.list.length <= 1 || i < 0 || i >= this.list.length) return false;
    this.list.splice(i, 1);
    this.keys.splice(i, 1);
    return true;
  }

  update(time: number): void {
    for (const w of this.list) w.update(time);
  }

  /** hits do not depend on which gun fired, the shot carries its own damage */
  onHit(s: Shot, e: Enemy): void {
    this.list[0].onHit(s, e);
  }
}
