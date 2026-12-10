import Phaser from 'phaser';
import { floor, label } from '../core/ui.ts';
import { button } from '../core/button.ts';
import type { Button } from '../core/button.ts';
import { getHud, setHud } from '../core/hud.ts';
import { toggleMute } from '../core/sound.ts';
import { playMusic, sfx } from '../core/audio.ts';
import { LAYERS, SHOP, WEAPONS, itemDef } from '../data/index.ts';
import { run } from '../logic/run.ts';
import type { Offer } from '../logic/run.ts';
import { canBuy, rerollCost, rollOffers, sellPrice } from '../logic/shop.ts';
import { applyItem, itemMaxHp } from '../logic/items.ts';
import { guideLine } from '../logic/guide.ts';
import type { StatName } from '../types.ts';
import type { GameScene } from './GameScene.ts';

// The guide's stall between waves: offers, reroll, lock, sell, and the build on the right.
// Runs on top of the paused GameScene; money is the 'coins' value of the HUD.

const CARD = { w: 160, h: 250, y: 250, gap: 14, left: 380 };
const STATS: Array<[StatName, string, 'num' | 'pct' | 'mul']> = [
  ['maxHp', 'Max HP', 'num'],
  ['regen', 'HP regen /s', 'num'],
  ['armor', 'Armor', 'num'],
  ['speed', 'Speed', 'num'],
  ['damage', 'Damage', 'mul'],
  ['attackSpeed', 'Attack speed', 'mul'],
  ['crit', 'Crit chance', 'pct'],
  ['range', 'Range', 'mul'],
  ['pickup', 'Pickup radius', 'num'],
  ['pierce', 'Extra pierce', 'num'],
  ['projectiles', 'Extra bullets', 'num'],
  ['burn', 'Burn chance', 'pct'],
  ['luck', 'Luck', 'pct'],
  ['greed', 'Greed', 'pct'],
  ['healOnKill', 'Heal on kill', 'pct'],
];

export class ShopScene extends Phaser.Scene {
  private gs!: GameScene;
  private next = 1;
  private wave = 0; // the wave that just ended, prices go by it
  private cards: Phaser.GameObjects.GameObject[] = [];
  private buildObjs: Phaser.GameObjects.GameObject[] = [];
  private cardRects: Phaser.GameObjects.Rectangle[] = [];
  private hovered = -1;
  private moneyText!: Phaser.GameObjects.Text;
  private rerollBtn!: Button;
  private tip!: Phaser.GameObjects.Text;

  constructor() {
    super('shop');
  }

  init(data: { wave: number }): void {
    this.next = data.wave;
    this.wave = Math.max(1, data.wave - 1);
  }

  create(): void {
    this.gs = this.scene.get('game') as GameScene;
    playMusic(this, 'amb-shop');
    this.cards = [];
    this.buildObjs = [];
    this.hovered = -1;
    const layer = this.gs.arena.index;
    const { width, height } = this.scale;

    floor(this, width, height, 5, 0, LAYERS[layer].floor, LAYERS[layer].floorWeights);
    this.add.rectangle(0, 0, width, height, 0x0d0812, 0.82).setOrigin(0);

    // the guide and his line
    this.add.rectangle(185, 360, 330, 680, 0x140c1c, 0.9).setStrokeStyle(3, 0x45304f);
    const line = guideLine(run, this.next, layer, Math.random);
    this.add.image(185, 300, 'shadow').setScale(7);
    this.add.sprite(185, 290, 'guide').setScale(8).setOrigin(0.5, 0.9).play(`guide-${line.stage}`);
    label(this, 185, 60, 'The Guide', 30, '#ffb347');
    label(this, 185, 420, `"${line.text}"`, 18, '#e8dcc8').setWordWrapWidth(290).setAlign('center').setOrigin(0.5, 0);

    label(this, 810, 40, `Shop - next is wave ${this.next}`, 30, '#ffb347');
    this.add.sprite(1150, 40, 'coin').setScale(4).play('coin-spin');
    this.moneyText = label(this, 1175, 40, '', 28, '#ffd08a').setOrigin(0, 0.5);

    this.rerollBtn = button(this, 600, 420, 220, 50, '', () => this.reroll());
    button(this, 1080, 420, 280, 50, 'Next wave  [Enter]', () => this.leave(), 22);
    this.tip = label(this, 810, 470, '', 16, '#9a8aa8');

    this.firstRoll();
    this.drawCards();
    this.drawBuild();
    this.refresh();

    const kb = this.input.keyboard!;
    kb.on('keydown-R', () => this.reroll());
    kb.on('keydown-L', () => this.toggleLock(this.hovered));
    kb.on('keydown-ENTER', () => this.leave());
    kb.on('keydown-M', () => toggleMute(this));
    this.events.once('shutdown', () => kb.removeAllListeners());
  }

  private get money(): number {
    return getHud(this.gs.registry, 'coins');
  }

  private set money(v: number) {
    setHud(this.gs.registry, { coins: v });
  }

  private get count(): number {
    return SHOP.offers + run.extraOffers;
  }

  /** new shop: locked offers stay, the rest is rolled again */
  private firstRoll(): void {
    const keep: Array<Offer | null> = [];
    for (let i = 0; i < this.count; i++) keep.push(run.locked[i] && run.offers[i] ? run.offers[i] : null);
    run.offers = rollOffers(this.wave, this.gs.player.stat('luck'), this.count, keep, run.discount, run.guaranteedRare, Math.random);
    run.locked = run.offers.map((_, i) => keep[i] !== null);
    run.guaranteedRare = false;
    run.rerolls = 0;
  }

  private reroll(): void {
    const cost = this.rerollPrice();
    if (this.money < cost) return this.deny('Not enough coins');
    sfx(this, 'reroll');
    if (run.freeRerolls > 0) run.freeRerolls -= 1;
    else {
      this.money -= cost;
      run.rerolls += 1;
    }
    const keep = run.offers.map((o, i) => (run.locked[i] ? o : null));
    run.offers = rollOffers(this.wave, this.gs.player.stat('luck'), this.count, keep, run.discount, false, Math.random);
    this.drawCards();
    this.refresh();
  }

  private rerollPrice(): number {
    return run.freeRerolls > 0 ? 0 : rerollCost(this.wave, run.rerolls);
  }

  private toggleLock(i: number): void {
    if (i < 0 || !run.offers[i] || !run.offers[i].key) return;
    run.locked[i] = !run.locked[i];
    sfx(this, 'lock');
    this.drawCards();
  }

  private buy(i: number): void {
    const offer = run.offers[i];
    if (!offer || !offer.key) return;
    const item = itemDef(offer.key);
    if (!item) return;
    if (!canBuy(this.money, offer, item, this.gs.weapons.list.length)) {
      return this.deny(this.money < offer.price ? 'Not enough coins' : `No free weapon slot (${SHOP.weaponSlots} max), sell one first`);
    }
    this.money -= offer.price;
    sfx(this, 'buy');
    if (item.kind === 'weapon' && item.weapon) {
      this.gs.weapons.add(item.weapon);
      run.weapons.push(item.weapon);
    } else {
      run.items.push(item.key);
      applyItem(item.key, run.items.length - 1);
      this.gs.buildChanged(itemMaxHp(item.key));
    }
    // empty slot until the next roll
    run.offers[i] = { key: '', price: 0 };
    run.locked[i] = false;
    this.say(`Bought ${item.name}`);
    this.drawCards();
    this.drawBuild();
    this.refresh();
  }

  private sell(i: number): void {
    const key = run.weapons[i];
    if (run.weapons.length <= 1) return this.deny('You need at least one weapon');
    const item = itemDef(`w-${key}`);
    if (!item || !this.gs.weapons.removeAt(i)) return;
    run.weapons.splice(i, 1);
    const got = sellPrice(item, this.wave);
    this.money += got;
    sfx(this, 'sell');
    this.say(`Sold ${item.name} for ${got}`);
    this.drawBuild();
    this.refresh();
  }

  private leave(): void {
    // contract rewards only last one shop
    run.discount = 0;
    run.extraOffers = 0;
    this.scene.stop();
    if (this.gs.hasContract(this.next)) {
      this.scene.launch('contract', { wave: this.next });
    } else {
      this.gs.startNextWave(this.next);
    }
  }

  private deny(s: string): void {
    sfx(this, 'deny');
    this.say(s);
  }

  private say(s: string): void {
    this.tip.setText(s).setAlpha(1);
    this.tweens.killTweensOf(this.tip);
    this.tweens.add({ targets: this.tip, alpha: 0, delay: 1500, duration: 400 });
  }

  private refresh(): void {
    this.moneyText.setText(String(this.money));
    const cost = this.rerollPrice();
    this.rerollBtn.setLabel(cost === 0 ? 'Reroll FREE  [R]' : `Reroll ${cost}  [R]`);
    this.rerollBtn.setEnabled(this.money >= cost);
    this.cardRects.forEach((r, i) => {
      const o = run.offers[i];
      if (!o || !o.key) return;
      r.setAlpha(this.money >= o.price ? 1 : 0.6);
    });
  }

  private drawCards(): void {
    for (const o of this.cards) o.destroy();
    this.cards = [];
    this.cardRects = [];
    const n = run.offers.length;
    const total = n * CARD.w + (n - 1) * CARD.gap;
    const startX = 810 - total / 2 + CARD.w / 2;

    run.offers.forEach((offer, i) => {
      const x = startX + i * (CARD.w + CARD.gap);
      const item = offer.key ? itemDef(offer.key) : undefined;
      const rect = this.add.rectangle(x, CARD.y, CARD.w, CARD.h, 0x1a1022, 0.95);
      this.cards.push(rect);
      this.cardRects.push(rect);
      if (!item) {
        rect.setStrokeStyle(3, 0x2a1d33);
        this.cards.push(label(this, x, CARD.y, 'SOLD', 22, '#5a4a66'));
        return;
      }
      const color = SHOP.colors[item.rarity];
      rect.setStrokeStyle(run.locked[i] ? 6 : 3, Phaser.Display.Color.HexStringToColor(color).color);
      rect.setInteractive({ useHandCursor: true });
      rect.on('pointerover', () => {
        this.hovered = i;
        rect.setFillStyle(0x2a1a36, 0.95);
      });
      rect.on('pointerout', () => {
        if (this.hovered === i) this.hovered = -1;
        rect.setFillStyle(0x1a1022, 0.95);
      });
      rect.on('pointerdown', () => this.buy(i));

      const top = CARD.y - CARD.h / 2;
      this.cards.push(label(this, x, top + 26, item.name, 17).setWordWrapWidth(CARD.w - 12).setAlign('center'));
      this.cards.push(label(this, x, top + 56, item.kind === 'weapon' ? `${item.rarity} weapon` : item.rarity, 14, color));
      let desc = item.desc;
      if (item.kind === 'weapon' && item.weapon) {
        const w = WEAPONS[item.weapon];
        desc = `${w.damage}${w.pellets > 1 ? ' x' + w.pellets : ''} dmg, ${(w.cooldown / 1000).toFixed(2)} s\n${item.desc}`;
      }
      this.cards.push(label(this, x, top + 80, desc, 14, '#c8b8d8').setWordWrapWidth(CARD.w - 16).setAlign('center').setOrigin(0.5, 0));
      this.cards.push(label(this, x, top + CARD.h - 54, `${offer.price}`, 24, '#ffd08a'));
      const lock = label(this, x, top + CARD.h - 20, run.locked[i] ? 'LOCKED' : 'lock [L]', 14, run.locked[i] ? '#ffb347' : '#6a5a78');
      lock.setInteractive({ useHandCursor: true }).on('pointerdown', (_p: unknown, _x: unknown, _y: unknown, ev: Phaser.Types.Input.EventData) => {
        ev.stopPropagation();
        this.toggleLock(i);
      });
      this.cards.push(lock);
    });
  }

  private drawBuild(): void {
    for (const o of this.buildObjs) o.destroy();
    this.buildObjs = [];
    const add = (o: Phaser.GameObjects.GameObject) => this.buildObjs.push(o);

    add(this.add.rectangle(810, 600, 860, 220, 0x140c1c, 0.9).setStrokeStyle(3, 0x45304f));
    add(label(this, 400, 510, `Weapons ${run.weapons.length}/${SHOP.weaponSlots}  (click to sell)`, 16, '#ffb347').setOrigin(0, 0.5));
    for (let i = 0; i < SHOP.weaponSlots; i++) {
      const x = 400 + (i % 3) * 120;
      const y = 555 + Math.floor(i / 3) * 70;
      const key = run.weapons[i];
      const box = this.add.rectangle(x, y, 110, 60, 0x1a1022).setOrigin(0, 0.5).setStrokeStyle(2, key ? 0x8a6a9a : 0x2a1d33);
      add(box);
      if (!key) continue;
      const item = itemDef(`w-${key}`);
      add(label(this, x + 55, y - 10, WEAPONS[key].name, 15));
      add(label(this, x + 55, y + 14, item ? `sell ${sellPrice(item, this.wave)}` : '', 13, '#9a8aa8'));
      box.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.sell(i));
    }

    // stats in three columns
    const p = this.gs.player;
    STATS.forEach(([stat, name, kind], i) => {
      const v = p.stat(stat);
      let s = '';
      if (kind === 'num') s = Number.isInteger(v) ? String(v) : v.toFixed(2);
      else if (kind === 'pct') s = `${Math.round(v * 100)}%`;
      else s = `${Math.round(v * 100)}%`;
      const col = Math.floor(i / 5);
      const x = 790 + col * 150;
      const y = 515 + (i % 5) * 34;
      add(label(this, x, y, name, 13, '#9a8aa8').setOrigin(0, 0.5));
      add(label(this, x, y + 14, s, 15).setOrigin(0, 0.5));
    });
    if (run.items.length > 0) {
      add(label(this, 1235, 690, `${run.items.length} items`, 13, '#6a5a78').setOrigin(1, 0.5));
    }
  }
}
