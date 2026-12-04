import Phaser from 'phaser';
import { DEPTH } from '../config.ts';
import { ITEMS, SHRINES } from '../data/index.ts';
import { bus } from '../core/events.ts';
import { addHud, announce } from '../core/hud.ts';
import { waveMods } from '../logic/contracts.ts';
import { run } from '../logic/run.ts';
import { applyItem, itemMaxHp } from '../logic/items.ts';
import { rarityChances, rollRarity } from '../logic/shop.ts';
import { sfx } from '../core/audio.ts';
import type { GameScene } from '../scenes/GameScene.ts';

const C = SHRINES.chest;
const TOUCH = 12;
const LUCK_BONUS = 0.25; // chests give a bit better stuff than the shop

interface Chest {
  sprite: Phaser.GameObjects.Sprite;
  opening: boolean;
}

/** Loot chests from elites (always with the Elite Hunt contract). Walk over one: a free item and some coins. Also heal on kill. */
export class Chests {
  private readonly game: GameScene;
  private chests: Chest[] = [];
  private offs: Array<() => void> = [];

  constructor(game: GameScene) {
    this.game = game;
    this.offs = [
      bus.on('eliteKilled', (x, y) => {
        if (waveMods.chestEveryElite || Math.random() < C.chance) this.drop(x, y);
      }),
      bus.on('enemyKilled', () => {
        // Bat Fang item
        const p = this.game.player;
        if (!p.dead && Math.random() < p.stat('healOnKill')) p.heal(1);
      }),
      // chests left on the floor open on their own when the fight ends
      bus.on('waveEnded', () => this.openAll()),
      bus.on('guardianDown', () => this.openAll()),
    ];
    game.events.once('shutdown', () => this.offs.forEach((off) => off()));
  }

  get spots(): Array<{ x: number; y: number }> {
    return this.chests.map((c) => ({ x: c.sprite.x, y: c.sprite.y - 6 }));
  }

  update(): void {
    const p = this.game.player;
    for (const c of this.chests) {
      if (!c.opening && Phaser.Math.Distance.Between(p.x, p.y, c.sprite.x, c.sprite.y) < TOUCH) this.open(c);
    }
  }

  private drop(x: number, y: number): void {
    const sprite = this.game.add.sprite(x, y, 'chest', 0).setOrigin(0.5, 0.85).setDepth(DEPTH.actor + y);
    sprite.preFX?.addGlow(0xffd84a, 2, 0, false, 0.1, 6);
    sprite.y -= 12;
    this.game.tweens.add({ targets: sprite, y, duration: 350, ease: 'Bounce.out' });
    this.chests.push({ sprite, opening: false });
  }

  private open(c: Chest): void {
    c.opening = true;
    c.sprite.play('chest-shake');
    c.sprite.once('animationcomplete', () => {
      c.sprite.play('chest-open');
      sfx(this.game, 'chest-open');
      this.reward(c.sprite.x, c.sprite.y);
      this.game.time.delayedCall(C.openMs, () => {
        this.game.tweens.add({ targets: c.sprite, alpha: 0, duration: 400, onComplete: () => c.sprite.destroy() });
        this.chests = this.chests.filter((x) => x !== c);
      });
    });
  }

  private openAll(): void {
    for (const c of this.chests) {
      if (c.opening) continue;
      c.opening = true;
      this.reward(c.sprite.x, c.sprite.y, true);
      c.sprite.destroy();
    }
    this.chests = [];
  }

  /** a random item (no weapons, slots could be full) and a few coins */
  /** `direct`: the wave is already over, coins go straight to the purse */
  private reward(x: number, y: number, direct = false): void {
    const wave = Math.max(1, this.game.waves.wave);
    const rarity = rollRarity(rarityChances(wave, this.game.player.stat('luck') + LUCK_BONUS), Math.random());
    let list = ITEMS.filter((i) => i.kind === 'item' && i.rarity === rarity);
    if (list.length === 0) list = ITEMS.filter((i) => i.kind === 'item');
    const item = list[Phaser.Math.Between(0, list.length - 1)];
    run.items.push(item.key);
    applyItem(item.key, run.items.length - 1);
    this.game.buildChanged(itemMaxHp(item.key));
    if (direct) {
      addHud(this.game.registry, 'coins', C.coins);
      run.earned += C.coins;
    } else {
      for (let i = 0; i < C.coins; i++) this.game.coins.drop(x + Phaser.Math.Between(-10, 10), y + Phaser.Math.Between(-5, 5));
    }
    this.game.effects.burst('puff', x, y - 8, 1.4);
    announce(this.game.registry, `Chest: ${item.name}\n${item.desc}`);
  }
}
