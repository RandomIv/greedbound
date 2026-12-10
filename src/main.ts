import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene.ts';
import { MenuScene } from './scenes/MenuScene.ts';
import { GalleryScene } from './scenes/GalleryScene.ts';
import { WorldScene } from './scenes/WorldScene.ts';
import { SelectScene } from './scenes/SelectScene.ts';
import { GameScene } from './scenes/GameScene.ts';
import { HudScene } from './scenes/HudScene.ts';
import { ShopScene } from './scenes/ShopScene.ts';
import { ContractScene } from './scenes/ContractScene.ts';
import { StoryScene } from './scenes/StoryScene.ts';
import { ResultsScene } from './scenes/ResultsScene.ts';
import { PauseScene } from './scenes/PauseScene.ts';
import { SCREEN } from './config.ts';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: SCREEN.width,
  height: SCREEN.height,
  backgroundColor: '#0d0812',
  pixelArt: true,
  roundPixels: true,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  physics: { default: 'arcade', arcade: { debug: false } },
  scene: [BootScene, MenuScene, GalleryScene, WorldScene, SelectScene, GameScene, HudScene, ShopScene, ContractScene, StoryScene, ResultsScene, PauseScene],
});

// handy for poking at the game from the browser console while developing
if (import.meta.env.DEV) (window as unknown as { game: Phaser.Game }).game = game;
