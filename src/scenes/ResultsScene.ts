import Phaser from 'phaser';
import { floor, label } from '../core/ui.ts';
import { button } from '../core/button.ts';
import { LAYERS, heroDef } from '../data/index.ts';
import { addRunToRecords } from '../logic/save.ts';
import { deathLine } from '../logic/guide.ts';
import type { HeroKey } from '../types.ts';
import { playMusic } from '../core/audio.ts';

// After a run, won or lost: wave reached, kills, coins earned, contracts done, records.

export interface Results {
  won: boolean;
  hero: HeroKey;
  wave: number;
  layer: string;
  layerIndex: number;
  kills: number;
  earned: number;
  contracts: number;
}

export class ResultsScene extends Phaser.Scene {
  private res!: Results;

  constructor() {
    super('results');
  }

  init(data: Results): void {
    this.res = data;
  }

  create(): void {
    const { width, height } = this.scale;
    const r = this.res;
    const layer = LAYERS[r.layerIndex] ?? LAYERS[0];
    floor(this, width, height, 5, 0, layer.floor, layer.floorWeights);
    this.add.rectangle(0, 0, width, height, 0x0d0812, 0.8).setOrigin(0);
    this.cameras.main.fadeIn(400, 0, 0, 0);
    playMusic(this, 'amb-shop');

    const { records, newBest } = addRunToRecords(r.hero, r.wave, r.kills, r.won);

    label(this, width / 2, 80, r.won ? 'THE SEAL IS BROKEN' : 'YOU DIED', 60, r.won ? '#ff6a2a' : '#e0584e');
    label(this, width / 2, 135, r.won ? 'You came for treasure. You found the end of the world.' : `${heroDef(r.hero).name} fell on wave ${r.wave}, ${r.layer}`, 20, '#c8b8d8');

    this.add.rectangle(width / 2, 300, 560, 220, 0x140c1c, 0.95).setStrokeStyle(3, 0x45304f);
    const rows: Array<[string, string]> = [
      ['Wave reached', `${r.wave} / 15${newBest ? '   NEW BEST!' : ''}`],
      ['Enemies killed', String(r.kills)],
      ['Coins earned', String(r.earned)],
      ['Contracts done', String(r.contracts)],
    ];
    rows.forEach(([k, v], i) => {
      label(this, width / 2 - 240, 225 + i * 48, k, 22, '#9a8aa8').setOrigin(0, 0.5);
      label(this, width / 2 + 240, 225 + i * 48, v, 24, i === 0 && newBest ? '#ffd84a' : '#f4ecdc').setOrigin(1, 0.5);
    });

    if (!r.won) {
      // the guide's last word on you
      this.add.sprite(width / 2 - 330, 480, 'guide').setScale(5).setOrigin(0.5, 0.9).play(`guide-${Math.min(2, r.layerIndex)}`);
      label(this, width / 2 - 270, 450, `"${deathLine(Math.random)}"`, 20, '#ffd08a').setOrigin(0, 0.5);
    }

    const wins = Object.values(records.wins).reduce((a, b) => a + b, 0);
    label(this, width / 2, 525, `Best wave ${records.bestWave}    Runs ${records.runs}    Total kills ${records.kills}    Wins ${wins}`, 18, '#9a8aa8');

    button(this, width / 2 - 170, 610, 300, 56, 'Play again  [Enter]', () => this.again());
    button(this, width / 2 + 170, 610, 300, 56, 'Menu  [Esc]', () => this.scene.start('menu'));
    const kb = this.input.keyboard!;
    kb.once('keydown-ENTER', () => this.again());
    kb.once('keydown-ESC', () => this.scene.start('menu'));
    this.events.once('shutdown', () => kb.removeAllListeners());
  }

  private again(): void {
    this.scene.start('game', { hero: this.res.hero });
  }
}
