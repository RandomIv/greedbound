import Phaser from 'phaser';
import { ARENA } from '../config.ts';
import { waveMods } from '../logic/contracts.ts';
import type { GameScene } from '../scenes/GameScene.ts';

// The Pit is dark. A dark layer over the arena with soft holes cut out around light:
// the hero (a lantern that flickers a little), shrines, chests, lava, explosions, muzzle flashes.
// The Darkness contract makes it nearly black with a small circle around the hero.
// Shots and explosions are drawn above the dark, so the fight stays readable.

const DEPTH_DARK = 460; // over actors (10 + y), under enemy shots (500)
const AMBIENT = [0.45, 0.6, 0.5]; // how dark each layer is
const DARKNESS = { alpha: 0.94, hero: 48 };
const HERO_LIGHT = 115;
const GLOWS: Record<string, number> = { lava: 46, explosion: 70, flash: 26, spikes: 0 };
const BRUSH = 128;

export class Lighting {
  private readonly game: GameScene;
  private readonly rt: Phaser.GameObjects.RenderTexture;
  private readonly brush: Phaser.GameObjects.Image;

  constructor(game: GameScene) {
    this.game = game;
    if (!game.textures.exists('light')) makeLightTexture(game);
    this.rt = game.add.renderTexture(0, 0, ARENA.width, ARENA.height).setOrigin(0).setDepth(DEPTH_DARK);
    this.brush = game.make.image({ key: 'light' }, false);
  }

  update(time: number): void {
    const game = this.game;
    const dark = waveMods.darkness;
    const alpha = dark ? DARKNESS.alpha : AMBIENT[game.arena.index] ?? 0.5;
    const rt = this.rt;
    rt.clear();
    rt.fill(0x05030a, alpha);

    // the hero's lantern
    const flicker = 1 + Math.sin(time / 90) * 0.03 + Math.sin(time / 37) * 0.02;
    const p = game.player;
    this.light(p.x, p.y - 8, (dark ? DARKNESS.hero : HERO_LIGHT) * flicker);
    if (dark) return; // nothing else shines in the Darkness

    for (const s of game.shrines.spots) this.light(s.x, s.y, 45);
    for (const c of game.chests.spots) this.light(c.x, c.y, 32);
    // anything that glows by itself: lava, explosions, muzzle flashes
    for (const obj of game.children.list) {
      if (!(obj instanceof Phaser.GameObjects.Sprite) || !obj.visible) continue;
      const r = GLOWS[obj.texture.key];
      if (r) this.light(obj.x, obj.y, r * obj.scaleX);
    }
  }

  private light(x: number, y: number, radius: number): void {
    this.brush.setPosition(x, y).setScale((radius * 2) / BRUSH);
    this.rt.erase(this.brush);
  }
}

/** a soft white circle: full in the middle, nothing at the edge */
function makeLightTexture(scene: Phaser.Scene): void {
  const tex = scene.textures.createCanvas('light', BRUSH, BRUSH)!;
  const ctx = tex.getContext();
  const g = ctx.createRadialGradient(BRUSH / 2, BRUSH / 2, 0, BRUSH / 2, BRUSH / 2, BRUSH / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.5, 'rgba(255,255,255,0.7)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, BRUSH, BRUSH);
  tex.refresh();
}
