import Phaser from 'phaser';
import { ARENA, DEPTH } from '../../config.ts';
import { HAZARDS } from '../../data/index.ts';
import { spikeTrapCount } from '../../logic/scaling.ts';
import { waveMods } from '../../logic/contracts.ts';
import { sfx } from '../../core/audio.ts';
import type { Hazard } from '../Hazards.ts';
import type { GameScene } from '../../scenes/GameScene.ts';

const S = HAZARDS.spikes;
const TILE = 16;
const MIN_APART = 70; // trap groups keep this far from each other and from the middle
/** Tile groups: 3 in a row, 3 in a column, or a 2x2 square. */
const SHAPES: Array<Array<[number, number]>> = [
  [[0, 0], [1, 0], [2, 0]],
  [[0, 0], [0, 1], [0, 2]],
  [[0, 0], [1, 0], [0, 1], [1, 1]],
];

type TrapState = 'down' | 'warn' | 'up';

interface Trap {
  tiles: Phaser.GameObjects.Sprite[];
  area: Phaser.Geom.Rectangle;
  armed: boolean;
  state: TrapState;
  next: number; // time of the next state change
  cycle: number; // id of the current thrust, so each one hits a target once
}

/** Spike traps (the caves): groups of floor tiles; armed ones go down, click, up, down again. */
export class SpikeTraps implements Hazard {
  private readonly game: GameScene;
  private traps: Trap[] = [];
  private cycles = 0;
  private heroCycle = -1;

  constructor(game: GameScene) {
    this.game = game;
  }

  enter(): void {
    const taken: Array<[number, number]> = [];
    for (let i = 0; i < S.groups; i++) {
      let gx = 0;
      let gy = 0;
      for (let tries = 0; tries < 40; tries++) {
        gx = Phaser.Math.Between(2, ARENA.width / TILE - 4) * TILE;
        gy = Phaser.Math.Between(2, ARENA.height / TILE - 3) * TILE;
        const farFromMiddle = Phaser.Math.Distance.Between(gx, gy, ARENA.width / 2, ARENA.height / 2) > MIN_APART;
        if (farFromMiddle && taken.every(([x, y]) => Phaser.Math.Distance.Between(x, y, gx, gy) > MIN_APART)) break;
      }
      taken.push([gx, gy]);
      const cells = SHAPES[Phaser.Math.Between(0, SHAPES.length - 1)];
      const tiles = cells.map(([cx, cy]) => this.game.add.sprite(gx + cx * TILE, gy + cy * TILE, 'spikes', 0).setOrigin(0).setDepth(DEPTH.floorMark));
      const w = (Math.max(...cells.map((c) => c[0])) + 1) * TILE;
      const h = (Math.max(...cells.map((c) => c[1])) + 1) * TILE;
      this.traps.push({ tiles, area: new Phaser.Geom.Rectangle(gx, gy, w, h), armed: false, state: 'down', next: 0, cycle: -1 });
    }
  }

  /** Arm more traps each wave, staggered so they do not all fire together. */
  startWave(wave: number, time: number): void {
    const count = Math.round(spikeTrapCount(wave) * waveMods.hazards);
    this.traps.forEach((t, i) => {
      t.armed = i < count;
      t.next = time + S.firstDelayMs + i * S.staggerMs;
      this.setState(t, 'down');
    });
  }

  update(time: number): void {
    for (const t of this.traps) {
      if (!t.armed) continue;
      if (time >= t.next) this.advance(t, time);
      if (t.state === 'up') this.stab(t);
    }
  }

  clear(): void {
    for (const t of this.traps) this.setState(t, 'down');
  }

  leave(): void {
    for (const t of this.traps) for (const tile of t.tiles) tile.destroy();
    this.traps = [];
  }

  /** Down, then a warning click, then up, then down again. */
  private advance(t: Trap, time: number): void {
    if (t.state === 'down') {
      this.setState(t, 'warn');
      t.next = time + S.warnMs;
    } else if (t.state === 'warn') {
      this.setState(t, 'up');
      t.cycle = ++this.cycles;
      t.next = time + S.upMs;
    } else {
      this.setState(t, 'down');
      t.next = time + S.downMs;
    }
  }

  /** Hurt everyone standing on raised spikes, once per thrust. Flying enemies are safe. */
  private stab(t: Trap): void {
    const player = this.game.player;
    if (this.heroCycle !== t.cycle && t.area.contains(player.x, player.y - 2)) {
      this.heroCycle = t.cycle;
      player.hurt(S.damage);
    }
    for (const e of this.game.enemies.alive()) {
      if (e.def.aboveFloor || e.spikeCycle === t.cycle) continue;
      if (t.area.contains(e.x, e.y - 2)) {
        e.spikeCycle = t.cycle;
        this.game.enemies.damage(e, S.damage);
      }
    }
  }

  private setState(t: Trap, state: TrapState): void {
    t.state = state;
    // the click before the spikes (GDD), then the stab
    if (state === 'warn') sfx(this.game, 'spike-click');
    else if (state === 'up') sfx(this.game, 'spike');
    for (const tile of t.tiles) {
      if (state === 'warn') tile.setFrame(1);
      else if (state === 'up') tile.play('spikes-up');
      else if (String(tile.frame.name) !== '0') tile.play('spikes-down');
    }
  }
}
