import { bus } from '../core/events.ts';
import { playMusic, sfx } from '../core/audio.ts';
import type { GameScene } from '../scenes/GameScene.ts';

const LAYER_MUSIC = ['amb-dirt', 'amb-caves', 'amb-volcano'];

/** Sounds for what the game announces on the bus, and the loop of the current layer. */
export class GameSounds {
  private readonly game: GameScene;

  constructor(game: GameScene) {
    this.game = game;
    const offs = [
      bus.on('waveStarted', () => sfx(game, 'wave-start')),
      bus.on('waveEnded', () => sfx(game, 'wave-end')),
      bus.on('enemyKilled', (_kind, elite) => sfx(game, elite ? 'kill-elite' : 'kill')),
      bus.on('guardianDown', () => sfx(game, 'guardian-die')),
      bus.on('heroHurt', () => sfx(game, 'hurt')),
      bus.on('heroDied', () => sfx(game, 'die')),
      bus.on('runWon', () => sfx(game, 'win')),
    ];
    game.events.once('shutdown', () => offs.forEach((off) => off()));
  }

  /** every frame of the fight: boss music while a guardian is up, otherwise the loop of this layer */
  update(): void {
    const g = this.game;
    if (g.waves.phase === 'guardian') playMusic(g, g.arena.isLastLayer ? 'music-final' : 'music-boss');
    else playMusic(g, LAYER_MUSIC[g.arena.index] ?? LAYER_MUSIC[0]);
  }
}
