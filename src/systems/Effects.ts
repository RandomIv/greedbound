import Phaser from 'phaser';
import { DEPTH } from '../config.ts';
import type { GameScene } from '../scenes/GameScene.ts';
import { sfx } from '../core/audio.ts';

const DANGER = 0xff3b3b;
const SHOCK = 0xffb347;
const SPAWN_MARK_MS = 900;

/** Visual effects only: one-shot animations, red danger marks on the floor, screen shake. Nothing here deals damage. */
export class Effects {
  private readonly game: GameScene;

  constructor(game: GameScene) {
    this.game = game;
  }

  /** Play a one-shot animation (its texture and animation share the key), then remove it. */
  burst(key: string, x: number, y: number, scale = 1, depth: number = DEPTH.effect): Phaser.GameObjects.Sprite {
    if (key === 'explosion') sfx(this.game, 'explode');
    const s = this.game.add.sprite(x, y, key).setDepth(depth).setScale(scale).play(key);
    s.once('animationcomplete', () => s.destroy());
    return s;
  }

  shake(ms: number, intensity: number): void {
    this.game.cameras.main.shake(ms, intensity);
  }

  /** A red cross where something is about to appear; `then` runs after 0.9 s if the fight is still on. */
  spawnMark(x: number, y: number, size: number, then: () => void): void {
    sfx(this.game, 'spawn');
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

  /** A red circle (squashed for the top-down view) that pulses for `ms`. The caller removes it. */
  dangerCircle(x: number, y: number, radius: number, squash: number, ms: number): Phaser.GameObjects.Ellipse {
    const c = this.game.add.ellipse(x, y, radius * 2, radius * 2 * squash, DANGER, 0.18).setDepth(DEPTH.floorMark);
    c.setStrokeStyle(1, DANGER, 0.9);
    this.game.tweens.add({ targets: c, alpha: 0.5, duration: ms / 6, yoyo: true, repeat: 2 });
    return c;
  }

  /** A red strip from (x, y) along `angle` that pulses. The caller removes it. */
  dangerLane(x: number, y: number, angle: number, length: number, width: number): Phaser.GameObjects.Rectangle {
    const lane = this.game.add.rectangle(x, y, length, width, DANGER, 0.22).setOrigin(0, 0.5).setRotation(angle).setDepth(DEPTH.floorMark);
    lane.setStrokeStyle(1, DANGER, 0.8);
    this.game.tweens.add({ targets: lane, alpha: 0.6, duration: 140, yoyo: true, repeat: 2 });
    return lane;
  }

  /** An orange ring rolling outwards over the floor. */
  shockRing(x: number, y: number, radius: number, squash: number): void {
    sfx(this.game, 'slam');
    const ring = this.game.add.circle(x, y, radius, SHOCK, 0).setStrokeStyle(3, SHOCK, 1).setDepth(DEPTH.floorMark + 1).setScale(0.1, 0.07);
    this.game.tweens.add({ targets: ring, scaleX: 1, scaleY: squash, alpha: 0, duration: 380, onComplete: () => ring.destroy() });
  }
}
