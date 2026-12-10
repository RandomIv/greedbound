import Phaser from 'phaser';
import { label } from '../core/ui.ts';
import { button } from '../core/button.ts';
import { announce, getHud, setHud } from '../core/hud.ts';
import { itemDef } from '../data/index.ts';
import { run } from '../logic/run.ts';
import { freeUpgrade, noContract, offerContracts, signContract } from '../logic/contracts.ts';
import { applyItem, itemMaxHp } from '../logic/items.ts';
import { sfx } from '../core/audio.ts';
import type { ContractDef } from '../types.ts';
import type { GameScene } from './GameScene.ts';

// Before a regular wave from wave 2: two contract scrolls, sign one (1, 2) or decline (3).

const SCROLL = { w: 380, h: 360, y: 360 };

export class ContractScene extends Phaser.Scene {
  private gs!: GameScene;
  private next = 2;
  private offers: ContractDef[] = [];
  private done = false;

  constructor() {
    super('contract');
  }

  init(data: { wave: number }): void {
    this.next = data.wave;
    this.done = false;
  }

  create(): void {
    this.gs = this.scene.get('game') as GameScene;
    const { width, height } = this.scale;
    this.add.rectangle(0, 0, width, height, 0x0d0812, 0.88).setOrigin(0);
    label(this, width / 2, 60, `Contracts for wave ${this.next}`, 36, '#ffb347');
    label(this, width / 2, 105, 'The guide unrolls two scrolls. Harder fight, better pay.', 18, '#c8b8d8');

    this.offers = offerContracts(run.lastContract, Math.random);
    this.offers.forEach((c, i) => this.scroll(width / 2 + (i === 0 ? -220 : 220), c, i));

    button(this, width / 2, 640, 300, 52, 'Decline both  [3]', () => this.pick(-1));

    const kb = this.input.keyboard!;
    kb.on('keydown-ONE', () => this.pick(0));
    kb.on('keydown-TWO', () => this.pick(1));
    kb.on('keydown-THREE', () => this.pick(-1));
    this.events.once('shutdown', () => kb.removeAllListeners());
  }

  private scroll(x: number, c: ContractDef, i: number): void {
    const top = SCROLL.y - SCROLL.h / 2;
    const paper = this.add.rectangle(x, SCROLL.y, SCROLL.w, SCROLL.h, 0xd8c39a).setStrokeStyle(4, 0x6a4a2a);
    // rolled ends
    this.add.rectangle(x, top, SCROLL.w + 30, 22, 0xb89a6a).setStrokeStyle(3, 0x6a4a2a);
    this.add.rectangle(x, top + SCROLL.h, SCROLL.w + 30, 22, 0xb89a6a).setStrokeStyle(3, 0x6a4a2a);

    const ink = (yy: number, s: string, size: number, color: string) =>
      this.add
        .text(x, yy, s, { fontFamily: '"Courier New", monospace', fontSize: `${size}px`, fontStyle: 'bold', color, align: 'center', wordWrap: { width: SCROLL.w - 50 } })
        .setOrigin(0.5, 0);
    ink(top + 30, `[${i + 1}]  ${c.name}`, 28, '#2a1a10');
    ink(top + 90, 'PENALTY', 16, '#6a4a2a');
    ink(top + 112, c.penalty, 20, '#a8221a');
    ink(top + 200, 'REWARD', 16, '#6a4a2a');
    ink(top + 222, c.reward, 20, '#1e7a22');
    ink(top + SCROLL.h - 40, 'click to sign', 14, '#6a4a2a');

    paper.setInteractive({ useHandCursor: true });
    paper.on('pointerover', () => paper.setFillStyle(0xe8d6ae));
    paper.on('pointerout', () => paper.setFillStyle(0xd8c39a));
    paper.on('pointerdown', () => this.pick(i));
  }

  private pick(i: number): void {
    if (this.done) return;
    this.done = true;
    const reg = this.gs.registry;
    if (i < 0 || !this.offers[i]) {
      noContract(run);
      setHud(reg, { contract: '' });
    } else {
      const c = this.offers[i];
      sfx(this, 'sign');
      const money = signContract(run, c.key, getHud(reg, 'coins'));
      setHud(reg, { coins: money, contract: c.name });
      if (c.key === 'tax') {
        // the reward comes right away
        const key = freeUpgrade(Math.random);
        run.items.push(key);
        applyItem(key, run.items.length - 1);
        this.gs.buildChanged(itemMaxHp(key));
        this.gs.time.delayedCall(1600, () => announce(reg, `Tax paid. Free upgrade: ${itemDef(key)?.name}`));
      }
    }
    this.scene.stop();
    this.gs.startNextWave(this.next);
  }
}
