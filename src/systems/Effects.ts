import Phaser from 'phaser';
import { DEPTH } from '../config.ts';
import type { GameScene } from '../scenes/GameScene.ts';

const DANGER = 0xff3b3b;
const SPAWN_MARK_MS = 900;

/** Visual effects only: one-shot animations, red danger marks on the floor, screen shake. Nothing here deals damage. */
export class Effects {
  private readonly game: GameScene;

  constructor(game: GameScene) {
    this.game = game;
  }

  /** Play a one-shot animation (its texture and animation share the key), then remove it. */
  burst(key: string, x: number, y: number, scale = 1, depth: number = DEPTH.effect): Phaser.GameObjects.Sprite {
    const s = this.game.add.sprite(x, y, key).setDepth(depth).setScale(scale).play(key);
    s.once('animationcomplete', () => s.destroy());
    return s;
  }

  shake(ms: number, intensity: number): void {
    this.game.cameras.main.shake(ms, intensity);
  }

  /** A red cross where something is about to appear; `then` runs after 0.9 s if the fight is still on. */
  spawnMark(x: number, y: number, size: number, then: () => void): void {
    const g = this.game.add.graphics().setDepth(DEPTH.floorMark);
    g.lineStyle(size > 6 ? 3 : 2, DANGER, 1);
    g.lineBetween(x - size, y - size, x + size, y + size);
    g.lineBetween(x - size, y + size, x + size, y - size);
    this.game.tweens.add({ targets: g, alpha: 0.2, duration: 150, yoyo: true, repeat: 2 });
    this.game.time.delayedCall(SPAWN_MARK_MS, () => {
      g.destroy();
      if (this.game.isPlaying()) then();
    });
  }
}
