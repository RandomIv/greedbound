import Phaser from 'phaser';
import { label } from '../core/ui.ts';
import { getHud } from '../core/hud.ts';

// Screen overlay: HP, coins, kills, wave and layer, wave timer, guardian health bar,
// big announcements (wave start, layer name, "the seal weakens"), death and ending screens.
// Everything is read from the registry through src/core/hud.ts; the game's systems write it.

export class HudScene extends Phaser.Scene {
  private bar!: Phaser.GameObjects.Graphics;
  private hpText!: Phaser.GameObjects.Text;
  private coinText!: Phaser.GameObjects.Text;
  private killText!: Phaser.GameObjects.Text;
  private waveText!: Phaser.GameObjects.Text;
  private timeText!: Phaser.GameObjects.Text;
  private bossText!: Phaser.GameObjects.Text;
  private announce!: Phaser.GameObjects.Text;
  private lastMessage = 0;
  private endShown = false;

  constructor() {
    super('hud');
  }

  create(): void {
    this.lastMessage = 0;
    this.endShown = false;
    this.bar = this.add.graphics();
    this.hpText = label(this, 140, 34, '', 16).setOrigin(0.5);
    this.add.sprite(40, 78, 'coin').setScale(4).play('coin-spin');
    this.coinText = label(this, 70, 78, '', 24).setOrigin(0, 0.5);
    this.killText = label(this, 1240, 34, '', 20).setOrigin(1, 0.5);
    this.waveText = label(this, 640, 28, '', 22);
    this.timeText = label(this, 640, 62, '', 28);
    this.bossText = label(this, 640, 628, '', 20, '#a8fff4');
    this.announce = label(this, 640, 220, '', 40, '#ffd08a').setAlpha(0).setAlign('center').setLineSpacing(8);
    label(this, 640, 700, 'WASD move   N skip wave (test)   U fake shop upgrade (test)   ESC menu', 14, '#9a8aa8');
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
    this.coinText.setText(String(getHud(r, 'coins')));
    this.killText.setText(`kills ${getHud(r, 'kills')}`);

    const wave = getHud(r, 'wave');
    const layer = getHud(r, 'layerName');
    this.waveText.setText(wave > 0 ? `Wave ${wave} / ${getHud(r, 'waveMax')}   -   ${layer}` : layer);
    const left = getHud(r, 'timeLeft');
    this.timeText.setText(left > 0 ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : '');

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

    const won = getHud(r, 'won');
    if (!this.endShown && (getHud(r, 'dead') || won)) {
      this.endShown = true;
      this.add.rectangle(0, 0, 1280, 720, 0x0d0812, won ? 0.75 : 0.6).setOrigin(0);
      if (won) {
        label(this, 640, 290, 'THE SEAL IS BROKEN', 64, '#ff6a2a');
        label(this, 640, 360, 'You came for treasure. Far below, something opens its eyes.', 22, '#c8b8d8');
        label(this, 640, 400, `coins ${getHud(r, 'coins')}   kills ${getHud(r, 'kills')}`, 22, '#ffd08a');
      } else {
        label(this, 640, 330, 'YOU DIED', 64, '#e0584e');
        label(this, 640, 380, `reached wave ${wave}, ${layer}`, 22, '#c8b8d8');
      }
      label(this, 640, 460, '[R] try again    [ESC] menu', 24);
    }
  }
}
