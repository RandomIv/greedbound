import Phaser from 'phaser';
import { label } from '../core/ui.ts';
import { getHud } from '../core/hud.ts';
import type { BuffIcon } from '../core/hud.ts';

// Screen overlay during the fight. Top left: HP and coins, shrine buffs under the HP bar.
// Top middle: wave, layer and timer. Top right: the signed contract and kills.
// Bottom: the guardian's health bar. Middle: big announcements.
// Everything is read from the registry (src/core/hud.ts); the game's systems write it.

const BUFF = { x: 24, y: 136, size: 48, gap: 8 };

export class HudScene extends Phaser.Scene {
  private bar!: Phaser.GameObjects.Graphics;
  private hpText!: Phaser.GameObjects.Text;
  private coinText!: Phaser.GameObjects.Text;
  private killText!: Phaser.GameObjects.Text;
  private waveText!: Phaser.GameObjects.Text;
  private timeText!: Phaser.GameObjects.Text;
  private contractTitle!: Phaser.GameObjects.Text;
  private contractText!: Phaser.GameObjects.Text;
  private bossText!: Phaser.GameObjects.Text;
  private announce!: Phaser.GameObjects.Text;
  private buffIcons: Phaser.GameObjects.Image[] = [];
  private buffTexts: Phaser.GameObjects.Text[] = [];
  private lastMessage = 0;
  private lastCoins = 0;

  constructor() {
    super('hud');
  }

  create(): void {
    this.lastMessage = 0;
    this.lastCoins = 0;
    this.buffIcons = [];
    this.buffTexts = [];
    this.bar = this.add.graphics();
    this.hpText = label(this, 140, 34, '', 16);
    this.add.sprite(36, 78, 'coin').setScale(4).play('coin-spin');
    this.coinText = label(this, 62, 78, '', 26, '#ffd08a').setOrigin(0, 0.5);

    this.waveText = label(this, 640, 28, '', 22);
    this.timeText = label(this, 640, 64, '', 30);

    this.contractTitle = label(this, 1256, 28, '', 14, '#9a8aa8').setOrigin(1, 0.5);
    this.contractText = label(this, 1256, 52, '', 20, '#ff8a6a').setOrigin(1, 0.5);
    this.killText = label(this, 1256, 84, '', 18).setOrigin(1, 0.5);

    this.bossText = label(this, 640, 628, '', 20, '#a8fff4');
    this.announce = label(this, 640, 220, '', 38, '#ffd08a').setAlpha(0).setAlign('center').setLineSpacing(8);
    const testKey = import.meta.env.DEV ? '   N skip wave (test)' : '';
    label(this, 640, 702, `WASD move   ESC / P pause   M mute${testKey}`, 14, '#6a5a78');

    for (let i = 0; i < 3; i++) {
      const x = BUFF.x + i * (BUFF.size + BUFF.gap) + BUFF.size / 2;
      this.buffIcons.push(this.add.image(x, BUFF.y, 'buffs', 0).setScale(BUFF.size / 16).setVisible(false));
      this.buffTexts.push(label(this, x + 14, BUFF.y + 14, '', 16).setVisible(false));
    }
  }

  update(): void {
    const r = this.registry;
    const hp = getHud(r, 'hp');
    const max = getHud(r, 'maxHp');
    const g = this.bar;
    g.clear();
    g.fillStyle(0x140c1c, 1).fillRect(20, 20, 240, 28);
    g.fillStyle(0x6e1a2c, 1).fillRect(24, 24, 232, 20);
    g.fillStyle(0xe0584e, 1).fillRect(24, 24, (232 * Math.max(0, hp)) / max, 20);
    g.fillStyle(0xff9a6e, 1).fillRect(24, 24, (232 * Math.max(0, hp)) / max, 4);
    this.hpText.setText(`${Math.ceil(hp)} / ${max}`);

    const coins = getHud(r, 'coins');
    this.coinText.setText(String(coins));
    if (coins > this.lastCoins) {
      // a little bounce on pickup
      this.tweens.killTweensOf(this.coinText);
      this.coinText.setScale(1.15);
      this.tweens.add({ targets: this.coinText, scale: 1, duration: 120 });
    }
    this.lastCoins = coins;

    const wave = getHud(r, 'wave');
    const layer = getHud(r, 'layerName');
    this.waveText.setText(wave > 0 ? `Wave ${wave} / ${getHud(r, 'waveMax')}   -   ${layer}` : layer);
    const left = getHud(r, 'timeLeft');
    this.timeText.setText(left > 0 ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : '');
    this.timeText.setColor(left > 0 && left <= 5 ? '#ff8a6a' : '#f4ecdc');

    const contract = getHud(r, 'contract');
    this.contractTitle.setText(contract ? 'CONTRACT' : '');
    this.contractText.setText(contract);
    this.killText.setText(`kills ${getHud(r, 'kills')}`);

    this.drawBuffs(g, getHud(r, 'buffs') ?? []);

    // guardian health bar
    const guardianMax = getHud(r, 'guardianMax');
    if (guardianMax > 0) {
      const w = 600;
      const x = 640 - w / 2;
      const frac = getHud(r, 'guardianHp') / guardianMax;
      g.fillStyle(0x140c1c, 1).fillRect(x - 4, 646, w + 8, 22);
      g.fillStyle(0x123a46, 1).fillRect(x, 650, w, 14);
      g.fillStyle(0x2a9fb0, 1).fillRect(x, 650, w * frac, 14);
      g.fillStyle(0xa8fff4, 1).fillRect(x, 650, w * frac, 3);
      this.bossText.setText(`Guardian: ${getHud(r, 'guardianName')}`);
    } else {
      this.bossText.setText('');
    }

    // announcements fade in, hold, fade out
    const id = getHud(r, 'messageId');
    if (id !== this.lastMessage) {
      this.lastMessage = id;
      const message = getHud(r, 'message');
      this.tweens.killTweensOf(this.announce);
      this.announce.setText(message).setAlpha(0).setScale(0.9);
      const long = message.includes('\n');
      this.tweens.add({ targets: this.announce, alpha: 1, scale: 1, duration: 250, hold: long ? 2000 : 1300, yoyo: true });
    }
  }

  /** shrine buffs: icon, a bar that shrinks under it, Aegis hits left */
  private drawBuffs(g: Phaser.GameObjects.Graphics, buffs: BuffIcon[]): void {
    this.buffIcons.forEach((icon, i) => {
      const b = buffs[i];
      icon.setVisible(!!b);
      this.buffTexts[i].setVisible(!!b && b.text !== '');
      if (!b) return;
      icon.setFrame(b.frame);
      this.buffTexts[i].setText(b.text);
      const x = BUFF.x + i * (BUFF.size + BUFF.gap);
      const y = BUFF.y + BUFF.size / 2 + 4;
      g.fillStyle(0x140c1c, 1).fillRect(x, y, BUFF.size, 6);
      g.fillStyle(0xa8fff4, 1).fillRect(x + 1, y + 1, (BUFF.size - 2) * b.left, 4);
    });
  }
}
