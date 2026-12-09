import type { GameScene } from '../scenes/GameScene.ts';

/** Visual effects only. Nothing here deals damage. */
export class Effects {
  private readonly game: GameScene;

  constructor(game: GameScene) {
    this.game = game;
  }

  shake(ms: number, intensity: number): void {
    this.game.cameras.main.shake(ms, intensity);
  }
}
