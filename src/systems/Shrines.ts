import Phaser from 'phaser';
import { DEPTH } from '../config.ts';
import { SHRINES } from '../data/index.ts';
import { bus } from '../core/events.ts';
import { announce, setHud } from '../core/hud.ts';
import type { BuffIcon } from '../core/hud.ts';
import { addModifier, removeSource } from '../logic/modifiers.ts';
import { waveMods } from '../logic/contracts.ts';
import { sfx } from '../core/audio.ts';
import type { ShrineKind } from '../types.ts';
import type { GameScene } from '../scenes/GameScene.ts';

const S = SHRINES;
const KINDS: ShrineKind[] = ['magnet', 'aegis', 'piercing'];
const BLINK_MS = 3000; // the shrine blinks this long before it fades
const MAGNET_PULL = 1000; // pickup radius bonus so every coin on the map flies in

interface Shrine {
  kind: ShrineKind;
  sprite: Phaser.GameObjects.Sprite;
  goneAt: number;
}

interface Buff {
  until: number;
  total: number;
}

/**
 * Power-up shrines (mid-wave): one appears every so often away from the hero, glows for 10 s,
 * walking over it gives a short buff. The same buff again resets its timer.
 */
export class Shrines {
  private readonly game: GameScene;
  private shrines: Shrine[] = [];
  private buffs: Partial<Record<ShrineKind, Buff>> = {};
  private aegisHits = 0;
  private nextCheck = 0;
  private offs: Array<() => void> = [];

  constructor(game: GameScene) {
    this.game = game;
    this.offs = [
      bus.on('waveStarted', () => (this.nextCheck = this.game.time.now + S.checkEveryMs)),
      bus.on('waveEnded', () => this.clear()),
      bus.on('guardianDown', () => this.clear()),
    ];
    game.events.once('shutdown', () => this.offs.forEach((off) => off()));
  }

  /** for the lights: where the shrines glow */
  get spots(): Array<{ x: number; y: number; color: number }> {
    return this.shrines.map((s) => ({ x: s.sprite.x, y: s.sprite.y - 8, color: Number(S.types[s.kind].color) }));
  }

  update(time: number): void {
    if (!this.game.isPlaying()) return;
    // a new shrine?
    if (time > this.nextCheck) {
      this.nextCheck = time + S.checkEveryMs;
      const max = this.game.waves.wave >= S.lateFromWave ? S.maxLate : S.max;
      if (!waveMods.noShrines && this.shrines.length < max && Math.random() < S.chance) this.spawn(time);
    }
    const p = this.game.player;
    for (const s of this.shrines.slice()) {
      if (time > s.goneAt) {
        this.remove(s, true);
      } else if (Phaser.Math.Distance.Between(p.x, p.y, s.sprite.x, s.sprite.y) < S.touch) {
        this.take(s, time);
      } else if (s.goneAt - time < BLINK_MS) {
        s.sprite.setAlpha(Math.floor(time / 150) % 2 ? 0.4 : 1);
      }
    }
    // buffs running out
    for (const kind of KINDS) {
      const b = this.buffs[kind];
      if (b && time > b.until) this.endBuff(kind);
    }
    this.showBuffs(time);
  }

  /** Aegis: eats a hit. Player.hurt asks this first. */
  absorbHit(): boolean {
    if (!this.buffs.aegis || this.aegisHits <= 0) return false;
    this.aegisHits -= 1;
    sfx(this.game, 'aegis-block');
    this.game.effects.burst('puff', this.game.player.x, this.game.player.y - 8);
    if (this.aegisHits <= 0) this.endBuff('aegis');
    return true;
  }

  private spawn(time: number): void {
    const kind = KINDS[Phaser.Math.Between(0, KINDS.length - 1)];
    const [x, y] = this.game.arena.freeSpot(0, S.heroGap);
    const sprite = this.game.add.sprite(x, y, 'shrines').setOrigin(0.5, 0.9).setDepth(DEPTH.actor + y).play(`shrine-${kind}`);
    sprite.preFX?.addGlow(Number(S.types[kind].color), 2, 0, false, 0.1, 6);
    sprite.setScale(0.2);
    this.game.tweens.add({ targets: sprite, scale: 1, duration: 300, ease: 'Back.out' });
    this.shrines.push({ kind, sprite, goneAt: time + S.lifeMs });
    sfx(this.game, 'shrine-appear');
  }

  private take(s: Shrine, time: number): void {
    const t = S.types[s.kind];
    this.remove(s, false);
    sfx(this.game, 'shrine-take');
    this.game.effects.burst('puff', s.sprite.x, s.sprite.y - 8, 1.5);
    this.game.cameras.main.flash(120, 255, 255, 255);

    const source = `shrine:${s.kind}`;
    removeSource(source); // the same buff again: start over
    for (const m of t.mods) addModifier({ stat: m.stat as never, op: m.op as 'add' | 'mul', value: m.value, source });
    if ('pullAll' in t && t.pullAll) addModifier({ stat: 'pickup', op: 'add', value: MAGNET_PULL, source });
    if ('blocks' in t && t.blocks) this.aegisHits = t.blocks;
    this.buffs[s.kind] = { until: time + t.ms, total: t.ms };
    const what = s.kind === 'aegis' ? 'blocks the next 3 hits' : s.kind === 'magnet' ? 'all coins fly to you' : 'shots pass through 3 more enemies';
    announce(this.game.registry, `${t.name}: ${what}`);
  }

  private endBuff(kind: ShrineKind): void {
    delete this.buffs[kind];
    removeSource(`shrine:${kind}`);
    if (kind === 'aegis') this.aegisHits = 0;
  }

  private remove(s: Shrine, fade: boolean): void {
    this.shrines = this.shrines.filter((x) => x !== s);
    if (fade) this.game.tweens.add({ targets: s.sprite, alpha: 0, duration: 300, onComplete: () => s.sprite.destroy() });
    else s.sprite.destroy();
  }

  private showBuffs(time: number): void {
    const icons: BuffIcon[] = [];
    for (const kind of KINDS) {
      const b = this.buffs[kind];
      if (!b) continue;
      icons.push({
        frame: S.types[kind].frame,
        left: Math.max(0, (b.until - time) / b.total),
        text: kind === 'aegis' ? String(this.aegisHits) : '',
      });
    }
    setHud(this.game.registry, { buffs: icons });
  }

  /** wave over: shrines go away, buffs end */
  clear(): void {
    for (const s of this.shrines.slice()) this.remove(s, true);
    for (const kind of KINDS) if (this.buffs[kind]) this.endBuff(kind);
    setHud(this.game.registry, { buffs: [] });
  }
}
